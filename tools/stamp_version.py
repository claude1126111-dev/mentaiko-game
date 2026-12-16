#!/usr/bin/env python3
"""
更新版本號：index.html 裡 style.css / story.js / game.js 的 ?v=，以及標題畫面右下角的版本文字。

每次要推上 GitHub 之前執行一次：
    python tools/stamp_version.py
手機瀏覽器看到新的 ?v= 就會重新下載檔案，不會沿用快取裡的舊版。
"""
import re
from datetime import datetime
from pathlib import Path

INDEX = Path(__file__).resolve().parent.parent / "index.html"
ver = datetime.now().strftime("%Y%m%d.%H%M")
s = INDEX.read_text(encoding="utf-8")
s, n = re.subn(r'((?:href|src)="(?:style\.css|story\.js|game\.js))(?:\?v=[^"]*)?"', rf'\1?v={ver}"', s)
s, m = re.subn(r'(<div class="ver">)[^<]*(</div>)', rf'\g<1>v{ver}\g<2>', s)
INDEX.write_text(s, encoding="utf-8")
print(f"版本 {ver}：更新了 {n} 個檔案連結、{m} 個版本文字")
