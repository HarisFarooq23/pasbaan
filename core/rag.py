"""Tiny dependency-free retriever (BM25) over the markdown knowledge bases.

Each '## ' section of a knowledge file is one chunk. Small enough that no vector DB is needed.
"""
import math
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path

KB_DIR = Path(__file__).resolve().parent.parent / "knowledge"
_STOP = set("the a an of to and or in on for is are be by with as at that this it from any not no".split())


def _tokens(text: str):
    return [t[:6] for t in re.findall(r"[a-z0-9]+", text.lower()) if t not in _STOP and len(t) > 1]  # crude stem


@lru_cache(maxsize=None)
def _load(kb_name: str):
    raw = (KB_DIR / kb_name).read_text(encoding="utf-8")
    chunks = []
    for part in re.split(r"\n(?=## )", raw):
        if part.startswith("## "):
            title, _, body = part[3:].partition("\n")
            chunks.append({"title": title.strip(), "text": body.strip()})
    docs = [_tokens(c["title"] + " " + c["title"] + " " + c["text"]) for c in chunks]
    df = Counter(t for d in docs for t in set(d))
    avgdl = sum(len(d) for d in docs) / max(len(docs), 1)
    return chunks, docs, df, avgdl


def retrieve(kb_name: str, query: str, k: int = 4):
    chunks, docs, df, avgdl = _load(kb_name)
    n, q = len(docs), _tokens(query)
    scores = []
    for i, d in enumerate(docs):
        tf, s = Counter(d), 0.0
        for t in q:
            if t in tf:
                idf = math.log(1 + (n - df[t] + 0.5) / (df[t] + 0.5))
                s += idf * tf[t] * 2.5 / (tf[t] + 1.5 * (0.25 + 0.75 * len(d) / avgdl))
        scores.append((s, i))
    top = [chunks[i] for s, i in sorted(scores, reverse=True)[:k] if s > 0]
    return top


def format_context(chunks):
    return "\n\n".join(f"[{c['title']}]\n{c['text']}" for c in chunks)


def all_context(kb_name: str):
    return format_context(_load(kb_name)[0])
