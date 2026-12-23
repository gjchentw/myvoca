#!/usr/bin/env python3
"""Build single-file index.html by embedding gzipped zh_dict.json into src/template.html."""

from __future__ import annotations

import base64
import gzip
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE_PATH = ROOT / "src" / "template.html"
DICT_PATH = ROOT / "tools" / "zh_dict.json"
OUTPUT_PATH = ROOT / "index.html"

SOURCE_COMMIT = "6a9806d"


def main() -> None:
    if not TEMPLATE_PATH.exists():
        raise SystemExit(f"Template not found: {TEMPLATE_PATH}")
    if not DICT_PATH.exists():
        raise SystemExit(f"Dictionary not found: {DICT_PATH}")

    raw_dict_text = DICT_PATH.read_text(encoding="utf-8")
    data = json.loads(raw_dict_text)
    if not isinstance(data, dict) or len(data) == 0:
        raise SystemExit("Dictionary JSON must be a non-empty object.")

    compact_json = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    compressed = gzip.compress(compact_json, compresslevel=9, mtime=0)
    b64_payload = base64.b64encode(compressed).decode("ascii")

    template = TEMPLATE_PATH.read_text(encoding="utf-8")
    replacements = {
        "__ZH_DICT_B64__": b64_payload,
        "__DICT_COUNT__": str(len(data)),
        "__SOURCE_COMMIT__": SOURCE_COMMIT,
    }

    output = template
    for key, value in replacements.items():
        if key not in output:
            raise SystemExit(f"Missing placeholder in template: {key}")
        output = output.replace(key, value)

    OUTPUT_PATH.write_text(output, encoding="utf-8")
    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(f"Built {OUTPUT_PATH.name} ({size_kb:.1f} KB, {len(data):,} words)")


if __name__ == "__main__":
    main()
