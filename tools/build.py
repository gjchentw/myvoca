#!/usr/bin/env python3
"""Build single-file index.html by embedding gzipped zh_dict.json into src/template.html."""

from __future__ import annotations

import base64
import gzip
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE_PATH = ROOT / "src" / "template.html"
DICT_PATH = ROOT / "tools" / "zh_dict.json"
OUTPUT_PATH = ROOT / "index.html"

SOURCE_COMMIT = "6a9806d"
PAYLOAD_RE = re.compile(r'const ZH_DICT_B64 = "([^"]+)";')


def load_sources() -> tuple[str, bytes, int]:
    if not TEMPLATE_PATH.exists():
        raise SystemExit(f"Template not found: {TEMPLATE_PATH}")
    if not DICT_PATH.exists():
        raise SystemExit(f"Dictionary not found: {DICT_PATH}")

    raw_dict_text = DICT_PATH.read_text(encoding="utf-8")
    data = json.loads(raw_dict_text)
    if not isinstance(data, dict) or len(data) == 0:
        raise SystemExit("Dictionary JSON must be a non-empty object.")

    compact_json = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    template = TEMPLATE_PATH.read_text(encoding="utf-8")
    return template, compact_json, len(data)


def render_template(template: str, b64_payload: str, word_count: int) -> str:
    replacements = {
        "__ZH_DICT_B64__": b64_payload,
        "__DICT_COUNT__": str(word_count),
        "__SOURCE_COMMIT__": SOURCE_COMMIT,
    }
    output = template
    for key, value in replacements.items():
        if key not in output:
            raise SystemExit(f"Missing placeholder in template: {key}")
        output = output.replace(key, value)
    return output


def check_sync() -> None:
    if not OUTPUT_PATH.exists():
        raise SystemExit(f"Built artifact not found: {OUTPUT_PATH}")

    template, compact_json, word_count = load_sources()
    built_html = OUTPUT_PATH.read_text(encoding="utf-8")

    match = PAYLOAD_RE.search(built_html)
    if not match:
        raise SystemExit("index.html is missing ZH_DICT_B64 payload.")

    embedded_b64 = match.group(1)
    try:
        decompressed = gzip.decompress(base64.b64decode(embedded_b64))
    except Exception as exc:
        raise SystemExit(f"Failed to decompress embedded dictionary in index.html: {exc}") from exc

    if decompressed != compact_json:
        raise SystemExit("index.html embedded dictionary is out of sync with tools/zh_dict.json. Run python3 tools/build.py.")

    expected_with_embedded = render_template(template, embedded_b64, word_count)
    if built_html != expected_with_embedded:
        raise SystemExit("index.html template content is out of sync with src/template.html. Run python3 tools/build.py.")

    print(f"Verified {OUTPUT_PATH.name} is in sync with src/template.html and tools/zh_dict.json ({word_count:,} words)")


def main() -> None:
    if "--check" in sys.argv[1:]:
        check_sync()
        return

    template, compact_json, word_count = load_sources()
    compressed = gzip.compress(compact_json, compresslevel=9, mtime=0)
    b64_payload = base64.b64encode(compressed).decode("ascii")

    output = render_template(template, b64_payload, word_count)
    OUTPUT_PATH.write_text(output, encoding="utf-8")
    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(f"Built {OUTPUT_PATH.name} ({size_kb:.1f} KB, {word_count:,} words)")


if __name__ == "__main__":
    main()
