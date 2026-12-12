"""Thin wrapper around the free Gemini API (Google AI Studio key).

Gemini reads PDFs and photos natively, so it also serves as the OCR step.
"""
import json
import os
import re

from google import genai
from google.genai import types

DEFAULT_MODEL = "gemini-flash-lite-latest"  # free tier, ~10x faster; set GEMINI_MODEL=gemini-flash-latest for max quality

_client = None


def _get_client():
    global _client
    if _client is None:
        key = os.getenv("GEMINI_API_KEY")
        if not key:
            try:
                import streamlit as st
                key = st.secrets.get("GEMINI_API_KEY")
            except Exception:
                key = None
        if not key:
            raise RuntimeError(
                "GEMINI_API_KEY is missing. Get a free key at https://aistudio.google.com/apikey "
                "and put it in a .env file or .streamlit/secrets.toml."
            )
        _client = genai.Client(api_key=key)
    return _client


def ask(prompt: str, file_bytes: bytes | None = None, mime_type: str | None = None,
        as_json: bool = False, temperature: float = 0.2):
    """Send a prompt (plus an optional PDF/image) to Gemini. Returns text, or a dict/list if as_json."""
    contents = []
    if file_bytes:
        contents.append(types.Part.from_bytes(data=file_bytes, mime_type=mime_type or "application/pdf"))
    contents.append(prompt)

    config = types.GenerateContentConfig(
        temperature=temperature,
        response_mime_type="application/json" if as_json else "text/plain",
    )
    resp = _get_client().models.generate_content(
        model=os.getenv("GEMINI_MODEL", DEFAULT_MODEL), contents=contents, config=config
    )
    text = resp.text or ""
    return _parse_json(text) if as_json else text


def _parse_json(text: str):
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # strip code fences / stray prose if the model adds any
        m = re.search(r"(\{.*\}|\[.*\])", text, re.S)
        if m:
            return json.loads(m.group(1))
        raise
