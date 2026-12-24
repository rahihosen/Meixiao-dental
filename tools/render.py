"""Render the restoration images with headless Edge or Chrome.

Usage: python tools/render.py [name ...]     (no names = all)
"""
import base64
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "img"
BROWSERS = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    shutil.which("chromium") or "",
    shutil.which("google-chrome") or "",
]

browser = next(b for b in BROWSERS if b and pathlib.Path(b).exists())
OUT.mkdir(parents=True, exist_ok=True)
url = (ROOT / "tools" / "render.html").as_uri() + "#" + ",".join(sys.argv[1:])
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    dom = subprocess.run(
        [browser, "--headless", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
         f"--user-data-dir={profile}", "--virtual-time-budget=600000", "--dump-dom", url],
        capture_output=True, text=True, encoding="utf-8", timeout=900,
    ).stdout
images = re.findall(r"IMG ([\w-]+) data:image/webp;base64,([A-Za-z0-9+/=]+)", dom)
if not images:
    sys.exit("No images rendered: " + dom[-600:])
for name, data in images:
    (OUT / f"{name}.webp").write_bytes(base64.b64decode(data))
    print(f"{name}.webp {len(data) * 3 // 4 // 1024} KB")
