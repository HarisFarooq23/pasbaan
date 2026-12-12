"""OCR step for bills: free and offline.

- PDFs with a text layer: text read directly with PyMuPDF (exact, instant)
- Scanned PDFs / photos: RapidOCR (PaddleOCR models on ONNX runtime, pip-only, no system install)
Words are regrouped into lines by vertical position, so bill tables stay readable for the LLM.
"""
from functools import lru_cache

import fitz  # PyMuPDF
import numpy as np


@lru_cache(maxsize=1)
def _engine():
    from rapidocr_onnxruntime import RapidOCR
    return RapidOCR()


def _image_to_lines(img_bytes: bytes):
    import cv2
    img = cv2.imdecode(np.frombuffer(img_bytes, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not read the image file.")
    h, w = img.shape[:2]
    if max(h, w) < 1600:  # upscale small phone photos: small text OCRs badly
        s = 1600 / max(h, w)
        img = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
    result, _ = _engine()(img)
    boxes = []
    for box, text, score in result or []:
        ys = [p[1] for p in box]
        boxes.append({"x": min(p[0] for p in box), "y": sum(ys) / 4, "h": max(ys) - min(ys),
                      "text": text, "conf": float(score)})
    return boxes


def _group_lines(boxes):
    """Put boxes whose vertical centres are close on the same line, left to right."""
    lines = []
    for b in sorted(boxes, key=lambda b: b["y"]):
        if lines and abs(lines[-1][0]["y"] - b["y"]) < max(b["h"], 8) * 0.6:
            lines[-1].append(b)
        else:
            lines.append([b])
    return "\n".join("   ".join(b["text"] for b in sorted(ln, key=lambda b: b["x"])) for ln in lines)


def ocr_bill(file_bytes: bytes, mime_type: str) -> dict:
    """Returns {"text": str, "method": str, "confidence": float|None, "pages": int}."""
    if mime_type == "application/pdf":
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        texts = [p.get_text("text", sort=True) for p in doc]
        if sum(len(t.strip()) for t in texts) > 200:  # digital PDF (e.g. downloaded from DISCO site)
            return {"text": "\n\n".join(texts), "method": "PDF text layer", "confidence": 1.0, "pages": len(doc)}
        # scanned PDF: render each page at 200 dpi and OCR it
        pages, confs = [], []
        for p in doc:
            boxes = _image_to_lines(p.get_pixmap(dpi=200).tobytes("png"))
            pages.append(_group_lines(boxes))
            confs += [b["conf"] for b in boxes]
        return {"text": "\n\n".join(pages), "method": "RapidOCR (scanned PDF)",
                "confidence": float(np.mean(confs)) if confs else None, "pages": len(doc)}

    boxes = _image_to_lines(file_bytes)
    return {"text": _group_lines(boxes), "method": "RapidOCR (image)",
            "confidence": float(np.mean([b["conf"] for b in boxes])) if boxes else None, "pages": 1}
