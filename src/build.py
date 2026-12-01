#!/usr/bin/env python3
"""build: src/travel.src.html -> public/index.html (stamps the build version)"""
from datetime import datetime
from pathlib import Path
try:
    from zoneinfo import ZoneInfo
    now = datetime.now(ZoneInfo('America/New_York'))
except Exception:
    now = datetime.now()
root = Path(__file__).resolve().parent.parent
src = (root / 'src' / 'travel.src.html').read_text(encoding='utf-8')
ver = now.strftime('%b %-d · %H:%M').lower()
(root / 'public').mkdir(exist_ok=True)
(root / 'public' / 'index.html').write_text(src.replace('__BUILD__', ver), encoding='utf-8')
print('built public/index.html — version', ver)
