#!/usr/bin/env python3
"""Static integrity checks for the TestMaker repository (stdlib only)."""

from __future__ import annotations

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "outputs" / "soru-sinav-atolyesi"


class ResourceParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.resources: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        candidates: list[str] = []
        if tag in {"script", "img", "source", "iframe"}:
            candidates.append(values.get("src") or "")
        if tag == "link":
            candidates.append(values.get("href") or "")
        for value in candidates:
            if value:
                self.resources.append(value)


def check(condition: bool, description: str) -> None:
    if not condition:
        print(f"FAIL  {description}")
        raise SystemExit(1)
    print(f"PASS  {description}")


def local_target(base: Path, reference: str) -> Path | None:
    parsed = urlsplit(reference)
    if parsed.scheme or parsed.netloc or reference.startswith(("#", "data:")):
        return None
    path = parsed.path
    if not path:
        return None
    return (base / path).resolve()


def main() -> int:
    app_html = APP / "index.html"
    root_html = ROOT / "index.html"
    app_js = APP / "app.js"
    styles = APP / "styles.css"
    manifest_file = APP / "manifest.webmanifest"
    service_worker = APP / "sw.js"

    for path, label in [
        (root_html, "Repository landing page exists"),
        (app_html, "Application HTML exists"),
        (app_js, "Application JavaScript exists"),
        (styles, "Application stylesheet exists"),
        (manifest_file, "PWA manifest exists"),
        (service_worker, "Service Worker exists"),
    ]:
        check(path.is_file(), label)

    root_text = root_html.read_text(encoding="utf-8")
    check("outputs/soru-sinav-atolyesi/" in root_text, "Landing page points to the application")

    parser = ResourceParser()
    parser.feed(app_html.read_text(encoding="utf-8"))
    missing = []
    for reference in parser.resources:
        target = local_target(APP, reference)
        if target is not None and not target.exists():
            missing.append(reference)
    check(not missing, "All local resources referenced by the application HTML exist" + (f": {missing}" if missing else ""))

    manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    check(manifest.get("name") == "Aren Academy TestMaker", "PWA manifest has the expected application name")
    icon_paths = [icon["src"] for icon in manifest.get("icons", []) if "src" in icon]
    check(bool(icon_paths), "PWA manifest declares at least one icon")
    missing_icons = [path for path in icon_paths if not (APP / path).is_file()]
    check(not missing_icons, "All PWA manifest icons exist" + (f": {missing_icons}" if missing_icons else ""))

    worker_text = service_worker.read_text(encoding="utf-8")
    asset_block = re.search(r"const LOCAL_ASSETS\s*=\s*\[(.*?)\];", worker_text, re.S)
    check(asset_block is not None, "Service Worker declares its local asset cache")
    cached_assets = re.findall(r'"([^"]+)"', asset_block.group(1))
    missing_cached = [asset for asset in cached_assets if not (APP / asset).exists()]
    check(not missing_cached, "All Service Worker cache entries exist" + (f": {missing_cached}" if missing_cached else ""))

    vendor = APP / "vendor"
    for license_file in [
        "LICENSE-html2canvas.txt",
        "LICENSE-jspdf.txt",
        "LICENSE-lucide.txt",
        "LICENSE-pdfjs.txt",
    ]:
        check((vendor / license_file).is_file(), f"Bundled dependency license exists: {license_file}")

    for fixture in ["crop-fixture.pdf", "crop-fixture.png", "verification.html", "verification.js"]:
        check((ROOT / "tests" / "browser" / fixture).is_file(), f"Browser regression asset exists: {fixture}")

    print("\nStatic repository checks passed. Browser interaction checks must be run separately.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
