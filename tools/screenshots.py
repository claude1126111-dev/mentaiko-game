#!/usr/bin/env python3
"""
用無頭 Edge（DevTools Protocol）以 390×844、2 倍像素比、手機觸控模擬，
自動跑一次完整遊戲並截下各幕與重點演出畫面，同時收集 console 錯誤。

用法：先在專案根目錄開本機伺服器
    python -m http.server 8765 --bind 127.0.0.1
再執行
    python tools/screenshots.py
截圖輸出到 screenshots/。需要：pip install websocket-client
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from base64 import b64decode
from pathlib import Path

import websocket  # websocket-client

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
URL = os.environ.get("GAME_URL", "http://127.0.0.1:8765/")
PORT = 9333
EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
]


class CDP:
    def __init__(self, ws_url: str):
        self.ws = websocket.create_connection(ws_url, timeout=300)
        self.id = 0
        self.errors: list[str] = []
        self.ignored: list[str] = []

    def _handle_event(self, msg: dict):
        m, p = msg.get("method"), msg.get("params", {})
        if m == "Runtime.exceptionThrown":
            d = p["exceptionDetails"]
            src = d.get("url") or next((f.get("url") for f in d.get("stackTrace", {}).get("callFrames", []) if f.get("url")), "")
            if not src.startswith(URL.rstrip("/")):
                self.ignored.append("exception（非遊戲來源）: " + (d.get("exception", {}).get("description") or d.get("text", "")).splitlines()[0] + f" @ {src or '未知來源'}")
                return
            self.errors.append("exception: " + (d.get("exception", {}).get("description") or d.get("text", "")))
        elif m == "Runtime.consoleAPICalled" and p.get("type") in ("error", "warning", "assert"):
            frames = p.get("stackTrace", {}).get("callFrames", [])
            if frames and not any(f.get("url", "").startswith(URL.rstrip("/")) for f in frames):
                self.ignored.append(f"console.{p['type']}（非遊戲來源）@ {frames[0].get('url') or '未知'}")
                return
            self.errors.append(f"console.{p['type']}: " + " ".join(str(a.get("value", a.get("description", ""))) for a in p["args"]))
        elif m == "Log.entryAdded" and p["entry"]["level"] in ("error", "warning"):
            e = p["entry"]
            if e.get("url") and not e["url"].startswith(URL.rstrip("/")):
                return  # 只計算遊戲本身的錯誤（排除瀏覽器擴充功能等）
            if "runtime.lastError" in (e.get("text") or ""):
                self.ignored.append("log（擴充功能 API）: " + e["text"])  # 只有擴充功能才有 runtime.lastError
                return
            self.errors.append(f"log.{e['level']}: {e.get('text')} {e.get('url', '')}")

    def call(self, method: str, **params):
        self.id += 1
        my = self.id
        self.ws.send(json.dumps({"id": my, "method": method, "params": params}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get("id") == my:
                if "error" in msg:
                    raise RuntimeError(f"{method}: {msg['error']}")
                return msg.get("result", {})
            self._handle_event(msg)

    def js(self, expr: str):
        r = self.call("Runtime.evaluate", expression=expr, awaitPromise=True, returnByValue=True)
        if "exceptionDetails" in r:
            raise RuntimeError(r["exceptionDetails"].get("exception", {}).get("description", r["exceptionDetails"]))
        return r.get("result", {}).get("value")

    def pump(self, seconds: float):
        """等待時也要讀事件，才收得到 console 錯誤。"""
        end = time.time() + seconds
        self.ws.settimeout(0.1)
        while time.time() < end:
            try:
                self._handle_event(json.loads(self.ws.recv()))
            except websocket.WebSocketTimeoutException:
                pass
        self.ws.settimeout(300)

    def shot(self, name: str):
        # 藏起瀏覽器擴充功能注入到頁面上的元件（不屬於遊戲）
        self.js("for (const e of document.querySelectorAll('html > :not(head):not(body), body > :not(#game):not(#debug):not(script)')) e.style.setProperty('display','none','important')")
        data = self.call("Page.captureScreenshot", format="png")["data"]
        p = OUT / f"{name}.png"
        p.write_bytes(b64decode(data))
        print(f"  截圖 {p.relative_to(ROOT)}")


HELPERS = r"""
window.__sleep = ms => new Promise(r => setTimeout(r, ms));
// 用台詞內容找節點編號（劇本增刪後不用改測試）
window.__at = (frag, off = 0) => { const i = __mentaiko.nodes.findIndex(n => (n.text || '').includes(frag)); if (i < 0) throw new Error('找不到：' + frag); return i + off; };
window.__ready = () => document.querySelector('#dialog').classList.contains('ready');
window.__go = async (pos, score = null, ms = 1500, policy = null) => {
  __mentaiko.policy(policy);
  __mentaiko.jump(pos, score);
  __mentaiko.policy(null);
  await __sleep(ms);
  if (!__ready() && !document.querySelector('#choices.on') && !document.querySelector('#itemPopup.on')) __mentaiko.tap();
  await __sleep(450);
  return __mentaiko.state().pos;
};
window.__freeze = () => document.getAnimations().forEach(a => a.pause());
window.__unfreeze = () => document.getAnimations().forEach(a => a.play());
window.__waitEnd = async (limit = 15000) => {
  const t0 = performance.now();
  while (!document.querySelector('#dialog.show-end') && performance.now() - t0 < limit) await __sleep(100);
  await __sleep(700);
  return document.querySelector('.end-score').textContent + '｜' + document.querySelector('#dialog .text').textContent;
};
// 自動玩完整遊戲：每 80ms 點一下，選項依 key 選
window.__playAll = async key => {
  document.querySelector('[data-act=start]').click();
  const t0 = performance.now(); const seen = new Set(); let items = 0;
  while (performance.now() - t0 < 240000) {
    await __sleep(80);
    if (document.querySelector('#dialog.show-end')) break;
    if (document.querySelector('#itemPopup.on')) { await __sleep(500); document.querySelector('#itemPopup').click(); items++; continue; }
    if (document.querySelector('#choices.on')) {
      const p = __mentaiko.state().pos;
      if (!seen.has(p)) { seen.add(p); await __sleep(350); __mentaiko.pick(key === 'B' ? 1 : 0); }
      continue;
    }
    __mentaiko.tap();
  }
  const s = __mentaiko.state();
  return { seconds: Math.round((performance.now() - t0) / 1000), choices: Object.keys(s.picks).length, score: s.score,
           items, end: document.querySelector('.end-score').textContent, egg: document.querySelector('#dialog .text').textContent };
};
"""


def main() -> int:
    edge = next((p for p in EDGE_CANDIDATES if Path(p).exists()), None)
    if not edge:
        print("找不到 Edge 或 Chrome", file=sys.stderr)
        return 1
    OUT.mkdir(exist_ok=True)
    profile = tempfile.mkdtemp(prefix="mentaiko-edge-")
    proc = subprocess.Popen([edge, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={profile}",
                             "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required",
                             "--disable-extensions", "--disable-component-extensions-with-background-pages",
                             "--disable-features=msEdgeWelcomePage,EdgeCollections",

                             "--window-size=390,844", "about:blank"],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try:
                req = urllib.request.Request(f"http://127.0.0.1:{PORT}/json/new?about:blank", method="PUT")
                page = json.load(urllib.request.urlopen(req))   # 自己開一個分頁，不用到別的頁面
                break
            except Exception:
                time.sleep(0.2)
        else:
            raise RuntimeError("Edge 沒有啟動")
        c = CDP(page["webSocketDebuggerUrl"])
        for d in ("Runtime", "Log", "Page"):
            c.call(f"{d}.enable")
        c.call("Emulation.setDeviceMetricsOverride", width=390, height=844, deviceScaleFactor=2, mobile=True)
        c.call("Emulation.setTouchEmulationEnabled", enabled=True, maxTouchPoints=5)
        c.call("Emulation.setUserAgentOverride",
               userAgent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36")

        def load(query=""):
            c.call("Page.navigate", url=URL + query)
            c.pump(1.5)
            c.js(HELPERS)
            for _ in range(100):
                if c.js("document.querySelector('#title .loading').textContent === '' && document.readyState === 'complete'"):
                    break
                c.pump(0.2)
            c.js("localStorage.clear()")

        # ---- 1. 完整遊玩（全選 A），確認流程與 console
        print("完整遊玩（全部選 A）…")
        load()
        print("  ", c.js("__playAll('A')"))
        # 玩完後全部章節解鎖：截章節選擇
        c.js("document.querySelector('[data-act=toTitle]').click()"); c.pump(.5)
        c.js("document.querySelector('[data-act=chapters]').click()"); c.pump(.8)
        c.shot("16_章節選擇")
        print("   章節：", c.js("[...document.querySelectorAll('.chapter-card')].map(b => (b.classList.contains('locked') ? '🔒' : '') + b.querySelector('.no').textContent + (b.querySelector('.meta') ? b.querySelector('.meta').textContent : '')).join('　')"))
        print("完整遊玩（全部選 B）…")
        load()
        print("  ", c.js("__playAll('B')"))

        # ---- 2. 截圖
        print("截圖…")
        load()
        c.pump(2.5)
        c.shot("00_標題")
        shots = [
            ("01_第一幕", "__go(17, null, 2600)"),
            ("02_第二幕", "__go(31, null, 2600)"),
            ("03_第三幕_選項", "__go(77, null, 2400)"),
        ]
        for name, js in shots:
            c.js(js); c.pump(0.6); c.shot(name)
        c.js("__mentaiko.pick(0)"); c.pump(0.55); c.shot("03b_第三幕_愛心加分")
        for name, js, extra in [
            ("04_第四幕", "__go(99, null, 2600)", 0.4),
            ("05_第五幕_十指緊扣", "__go(127, null, 2600)", 1.2),
            ("06_第六幕_剪影登場", "__go(__at('嘿嘿嘿～妹妹～'), null, 2600)", 0.4),
            ("06b_第六幕", "__go(__at('走嘛走嘛'), null, 2600)", 0.4),
            ("07_第七幕", "__go(__at('我喜歡你'), null, 2600)", 0.4),
        ]:
            c.js(js); c.pump(extra); c.shot(name)

        # 過肩摔：在動畫進行中凍結畫面
        c.js("__mentaiko.jump(__at('畫面震動'))"); c.pump(0.14); c.js("__freeze()"); c.shot("08_過肩摔"); c.js("__unfreeze()")
        c.js("__go(__at('誰准你動我的女人'), null, 2000)"); c.pump(0.3); c.shot("08b_誰准你動我的女人")

        # 信天翁娃娃
        c.js("__go(139, null, 1800)"); c.pump(1.6); c.shot("09_獲得信天翁娃娃")
        c.js("document.querySelector('#itemPopup').click()")
        c.js("__go(148, null, 1800, 'B')"); c.pump(1.8); c.shot("09b_取名明太子")
        c.js("document.querySelector('#itemPopup').click()"); c.pump(0.6); c.shot("09c_右上角娃娃圖示")

        # 親吻 CG
        c.js("__mentaiko.jump(__mentaiko.marks.kiss)"); c.pump(3.0); c.shot("10a_親吻CG_浮現中")
        c.pump(2.6); c.js("__ready() || __mentaiko.tap()"); c.pump(0.5); c.shot("10_親吻CG")
        c.js("__go(__at('雪花緩緩飄落'), null, 2500)"); c.pump(1.0); c.shot("10b_親吻CG_飄雪")
        c.js("__go(__at('下雪了', 1), null, 2200)"); c.pump(0.4); c.shot("10c_下雪後回到立繪")

        # 結局
        for score, name in [(15, "11_一般結局_15分"), (20, "12_真愛結局_20分"), (11, "13_結局_11分")]:
            c.js(f"__mentaiko.jump(__mentaiko.marks.end, {score})")
            print("  ", c.js("__waitEnd()"))
            c.pump(0.3)
            c.shot(name)

        # 記錄、相簿
        c.js("__go(60, null, 2400)")
        c.js("document.querySelector('[data-act=log]').click()"); c.pump(0.4); c.shot("14_對話記錄")
        c.js("document.querySelector('[data-act=closeLog]').click(); document.querySelector('[data-act=toTitle]').click();")
        c.js("document.querySelector('[data-act=album]').click()"); c.pump(0.6); c.shot("15_回憶相簿")

        for e in dict.fromkeys(c.ignored):
            print("  已略過", e)
        print("\nconsole 錯誤／警告：", "無" if not c.errors else "")
        for e in c.errors:
            print("  ", e)
        return 1 if c.errors else 0
    finally:
        proc.terminate()


if __name__ == "__main__":
    sys.exit(main())
