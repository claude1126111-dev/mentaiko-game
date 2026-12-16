#!/usr/bin/env python3
"""
更新 assets/audio/index.json（遊戲用它判斷有哪些 BGM mp3）。

放了新的 mp3 之後執行一次：
    python tools/audio_manifest.py
GitHub Pages 不會列出資料夾內容，所以線上版只看這份清單；
沒有列在清單裡的曲目會改用遊戲內建的合成 BGM。
"""
import json
from pathlib import Path

AUDIO = Path(__file__).resolve().parent.parent / "assets" / "audio"
files = sorted(p.name for p in AUDIO.glob("*.mp3"))
(AUDIO / "index.json").write_text(json.dumps({"files": files}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"assets/audio/index.json：{files or '（沒有 mp3，全部使用合成 BGM）'}")
