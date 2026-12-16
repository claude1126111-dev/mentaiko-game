#!/usr/bin/env python3
"""
劇本轉檔：story/script.md → story.js

用法（在專案根目錄執行）：
    python tools/parse_script.py

story/script.md 是唯一的劇本來源；改完劇本重跑這支程式即可，
game.js 不寫死任何台詞。

輸出格式（window.STORY）：
- nodes：一維陣列，遊戲用「節點編號」當劇本位置（存檔、除錯都用它）。
  - {t:"chapter", n, title, bg}
  - {t:"scene", text, bg, bgm, bgmText}
  - {t:"say", who, name, expr, text, inner, fx:[...]}
      who：yurou / lingling / villain，NPC 為 null（只顯示名牌）
      expr：表情檔名；null 代表沿用該角色上一次的表情（遊戲執行時決定）
      inner：true = 內心旁白（旁白樣式、沒有名牌）
  - {t:"choice", n, q, opts:[{key, text, score, to}]}
  - {t:"goto", to}        分支播完跳回【合流】
  - {t:"fx", name}        純演出（BGM 戛然而止、過肩摔、親吻 CG）
  - {t:"end"}
- eggs：好感度彩蛋（結局表格）
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "story" / "script.md"
OUT = ROOT / "story.js"

EXPECTED_CHOICES = 10
EXPECTED_MAX = 20
EXPECTED_MIN = 11

CHARACTERS = {
    "語柔": "yurou",
    "鄺玲玲": "lingling",
    "噁女亘": "villain",
}
NPCS = {"服務生", "廣播", "攤販老闆", "路人"}
EXPRESSIONS = {
    "yurou": {"開心": "happy", "發亮": "sparkle", "害羞": "shy", "驚嚇": "scared", "驚訝": "surprised", "感動": "moved"},
    "lingling": {"冷淡": "cold", "微笑": "smile", "害羞": "shy", "驚訝": "surprised", "霸氣": "fierce", "溫柔": "gentle"},
    "villain": {"猥瑣笑": "creepy", "得意": "smug", "惱羞成怒": "rage"},
}
# 第一幕～第三幕 → 餐廳；第四幕 → 門口；第五幕 → 市集；第六、七幕與結局 → 聖誕樹
CHAPTER_BG = {1: "restaurant", 2: "restaurant", 3: "restaurant", 4: "door", 5: "market", 6: "tree", 7: "tree"}
CN_NUM = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10}
# BGM 提示文字 → assets/audio/<檔名>.mp3（依關鍵字，先比對到的優先）
BGM_KEYWORDS = [("爵士", "jazz"), ("心跳", "heartbeat"), ("吉他", "guitar"), ("鋼琴", "piano"), ("聖誕歌", "christmas"), ("反派", "villain")]
# BGM 提示裡的演出變化：遠處 → 悶悶的小聲；淡入 → 慢慢淡入
BGM_VARIANTS = [("遠處", "distant"), ("淡入", "fadein"), ("加快", "fast")]

# 依台詞內容觸發的演出（each=False 代表只觸發第一次出現的那句）
LINE_FX = [
    ("誰准你動我的女人", "focusLines", False),   # 玲玲放大＋集中線
    ("這是信天翁喔", "itemAlbatross", False),     # 彈出信天翁娃娃
    ("十指緊扣", "pinkGlow", False),             # 畫面邊緣淡粉色光暈
    ("消失在人群裡", "villainExit", False),       # 噁女亘往側邊快速退場
    ("下雪了", "cgEnd", False),                  # 親吻 CG 淡出，回到聖誕樹＋立繪
]
# 【音效】【特效】【演出】→ 演出指令
STAGE_FX = [
    ("戛然而止", "bgmStop"),
    ("畫面震動", "throw"),
    ("親吻", "kissCG"),
    ("雪花", "snow"),
]
# 選項文字含這些字時，對該選項第一句加上演出
OPTION_FX = [("取名", "albatrossNamed")]

RE_CHAPTER = re.compile(r"^##\s*第(.+?)幕[：:]\s*(.+)$")
RE_SECTION = re.compile(r"^##\s+(.+)$")
RE_SCENE = re.compile(r"^【場景】(.+?)(?:｜BGM[：:](.+))?$")
RE_STAGE = re.compile(r"^【(音效|特效|演出)】(.+)$")
RE_CHOICE = re.compile(r"^\*\*【選擇\s*(\d+)】(.+?)\*\*$")
RE_OPTION = re.compile(r"^-\s*\*\*([AB])｜(.+?)（好感\s*\+(\d+)）\*\*$")
RE_SUB = re.compile(r"^\s+-\s+(.+)$")
RE_LINE = re.compile(r"^(?P<name>[^（(：:「\s]+)(?:[（(](?P<paren>[^）)]+)[）)])?[：:](?P<body>.+)$")
RE_EGG = re.compile(r"^\|\s*(\d+)\s*[–\-~～]\s*(\d+)\s*\|\s*(.+?)\s*\|$")


class ScriptError(Exception):
    pass


def cn_to_int(s: str) -> int:
    s = s.strip()
    if s.isdigit():
        return int(s)
    if s in CN_NUM:
        return CN_NUM[s]
    if s.startswith("十"):
        return 10 + CN_NUM.get(s[1:], 0)
    raise ScriptError(f"看不懂的幕數：{s}")


def bgm_of(text: str | None) -> str | None:
    if not text:
        return None
    for kw, name in BGM_KEYWORDS:
        if kw in text:
            return name
    return None


def strip_quotes(s: str) -> str:
    s = s.strip()
    if s.startswith("「") and s.endswith("」"):
        return s[1:-1]
    return s


class Parser:
    def __init__(self, lines: list[str]):
        self.lines = lines
        self.nodes: list[dict] = []
        self.eggs: list[dict] = []
        self.chapter = 0
        self.fx_used: set[str] = set()
        self.warnings: list[str] = []

    def err(self, ln: int, msg: str):
        raise ScriptError(f"script.md 第 {ln} 行：{msg}\n  > {self.lines[ln - 1].rstrip()}")

    # ---- 單句台詞
    def parse_line(self, text: str, ln: int) -> dict:
        m = RE_LINE.match(text.strip())
        if not m:
            self.err(ln, "看不懂這一行（應為「角色（表情）：「台詞」」）")
        name, paren, body = m.group("name"), m.group("paren"), strip_quotes(m.group("body"))
        node = {"t": "say", "who": None, "name": name, "expr": None, "text": body, "inner": False}
        if name in ("？？？", "???"):
            # 噁女亘以黑色剪影登場，名牌顯示「？？？」
            node.update(who="villain", name="？？？", silhouette=True)
        elif name in CHARACTERS:
            who = CHARACTERS[name]
            node["who"] = who
            if paren == "內心":
                if who != "yurou":
                    self.err(ln, "只有語柔有（內心）旁白")
                node.update(inner=True, name=None)
            elif paren:
                expr = EXPRESSIONS[who].get(paren)
                if not expr:
                    self.err(ln, f"{name} 沒有「{paren}」這個表情；可用：{'、'.join(EXPRESSIONS[who])}")
                node["expr"] = expr
        else:
            if name not in NPCS:
                self.warnings.append(f"第 {ln} 行：未登記的角色「{name}」，當作 NPC（只顯示名牌）")
            if paren:  # NPC 沒有表情，括號內容當作語氣提示放在台詞前
                node["text"] = f"（{paren}）{body}"
        fx = []
        for kw, name_fx, each in LINE_FX:
            if kw in body and (each or name_fx not in self.fx_used):
                fx.append(name_fx)
                self.fx_used.add(name_fx)
        if fx:
            node["fx"] = fx
        node["ln"] = ln
        return node

    def stage(self, kind: str, text: str, ln: int) -> dict:
        for kw, name in STAGE_FX:
            if kw in text:
                if name == "snow":
                    # 「雪花緩緩飄落」是在 CG 上播放的一句旁白，同時開始飄雪
                    return {"t": "say", "who": None, "name": None, "expr": None,
                            "text": text.strip().rstrip("。") + "……", "inner": True,
                            "fx": ["snow"], "ln": ln}
                return {"t": "fx", "name": name, "text": text, "ln": ln}
        # 劇本中途換 BGM：【音效】BGM：<曲名關鍵字>（變化）；停止：【音效】BGM …停止（含「瞬間」就立刻切斷）
        if "BGM" in text:
            bgm = bgm_of(text)
            if bgm:
                var = next((v for kw, v in BGM_VARIANTS if kw in text), "")
                return {"t": "fx", "name": "bgm", "bgm": bgm, "bgmVar": var, "text": text, "ln": ln}
            if "停止" in text or "淡出" in text:
                return {"t": "fx", "name": "bgm", "bgm": None, "cut": "瞬間" in text, "text": text, "ln": ln}
        self.warnings.append(f"第 {ln} 行：【{kind}】{text} 沒有對應的演出，已略過")
        return {}

    # ---- 主流程
    def run(self):
        section = None  # "story" / "summary" / "ending"
        i = 0
        n = len(self.lines)
        while i < n:
            raw = self.lines[i].rstrip("\n")
            ln = i + 1
            line = raw.strip()
            i += 1
            if not line or line.startswith("# ") or line.startswith("---"):
                continue
            m = RE_CHAPTER.match(line)
            if m:
                section = "story"
                self.chapter = cn_to_int(m.group(1))
                self.nodes.append({"t": "chapter", "n": self.chapter, "title": f"第{m.group(1)}幕：{m.group(2).strip()}",
                                   "bg": CHAPTER_BG.get(self.chapter, "tree"), "ln": ln})
                continue
            m = RE_SECTION.match(line)
            if m:
                title = m.group(1)
                if "遊戲概要" in title:
                    section = "summary"
                elif "結局" in title:
                    section = "ending"
                else:
                    section = "skip"
                    self.warnings.append(f"第 {ln} 行：未知的段落「{title}」，已略過")
                continue
            if section == "ending":
                m = RE_EGG.match(line)
                if m:
                    self.parse_egg(int(m.group(1)), int(m.group(2)), m.group(3), ln)
                continue
            if section != "story":
                continue
            if line.startswith("###"):
                continue

            m = RE_SCENE.match(line)
            if m:
                bgm_text = (m.group(2) or "").strip() or None
                bgm = bgm_of(bgm_text)
                if bgm_text and not bgm:
                    self.warnings.append(f"第 {ln} 行：BGM「{bgm_text}」沒有對應的檔名")
                var = next((v for kw, v in BGM_VARIANTS if bgm_text and kw in bgm_text), "")
                self.nodes.append({"t": "scene", "text": m.group(1).strip(), "bg": CHAPTER_BG.get(self.chapter, "tree"),
                                   "bgm": bgm, "bgmVar": var, "bgmText": bgm_text, "ln": ln})
                continue
            m = RE_STAGE.match(line)
            if m:
                node = self.stage(m.group(1), m.group(2), ln)
                if node:
                    self.nodes.append(node)
                continue
            m = RE_CHOICE.match(line)
            if m:
                i = self.parse_choice(int(m.group(1)), m.group(2).strip(), i, ln)
                continue
            if line == "【合流】":
                self.err(ln, "【合流】前面沒有選項")
            if line.startswith("**") or line.startswith("- "):
                self.err(ln, "看不懂這一行（選項格式應為「- **A｜…（好感 +N）**」）")
            self.nodes.append(self.parse_line(line, ln))
        self.nodes.append({"t": "end"})

    def parse_choice(self, num: int, question: str, i: int, ln: int) -> int:
        choice = {"t": "choice", "n": num, "q": question, "opts": [], "ln": ln}
        branches: list[list[dict]] = []
        cur: list[dict] | None = None
        n = len(self.lines)
        while i < n:
            raw = self.lines[i].rstrip("\n")
            line = raw.strip()
            cln = i + 1
            i += 1
            if not line:
                continue
            if line == "【合流】":
                break
            m = RE_OPTION.match(line)
            if m:
                opt_text = m.group(2).strip()
                choice["opts"].append({"key": m.group(1), "text": opt_text, "score": int(m.group(3))})
                cur = []
                branches.append(cur)
                continue
            m = RE_SUB.match(raw)
            if m and cur is not None:
                sub = m.group(1).strip()
                sm = RE_STAGE.match(sub)
                node = self.stage(sm.group(1), sm.group(2), cln) if sm else self.parse_line(sub, cln)
                if node:
                    cur.append(node)
                continue
            self.err(cln, f"【選擇 {num}】裡看不懂這一行，或缺少【合流】")
        else:
            self.err(ln, f"【選擇 {num}】後面找不到【合流】")
        if len(choice["opts"]) != 2:
            self.err(ln, f"【選擇 {num}】應該有 A、B 兩個選項，找到 {len(choice['opts'])} 個")
        for opt, br in zip(choice["opts"], branches):
            for kw, fx in OPTION_FX:
                if kw in opt["text"] and br:
                    br[0].setdefault("fx", []).append(fx)

        self.nodes.append(choice)
        goto_nodes = []
        for opt, br in zip(choice["opts"], branches):
            opt["to"] = len(self.nodes)
            self.nodes.extend(br)
            g = {"t": "goto", "to": None}
            self.nodes.append(g)
            goto_nodes.append(g)
        merge = len(self.nodes)
        for g in goto_nodes:
            g["to"] = merge
        return i

    def parse_egg(self, lo: int, hi: int, cell: str, ln: int):
        true_love = "真愛" in cell
        text = re.sub(r"＋解鎖.*$", "", cell).strip()
        node = self.parse_line(text, ln)
        node.pop("fx", None)
        self.eggs.append({"min": lo, "max": hi, "trueLove": true_love, **node})


def score_range(nodes: list[dict]) -> tuple[int, int]:
    choices = [n for n in nodes if n["t"] == "choice"]
    return (sum(max(o["score"] for o in c["opts"]) for c in choices),
            sum(min(o["score"] for o in c["opts"]) for c in choices))


def print_stats(nodes: list[dict], eggs: list[dict]) -> list[str]:
    problems = []
    per = {}
    chap = None
    in_branch = False
    for idx, nd in enumerate(nodes):
        if nd["t"] == "chapter":
            chap = nd["title"]
            per[chap] = {"main": 0, "branch": 0, "choices": 0}
        elif chap is None:
            continue
        elif nd["t"] == "choice":
            per[chap]["choices"] += 1
            in_branch = True
        elif nd["t"] == "goto":
            # 最後一個 goto 之後回到主線
            in_branch = not (idx + 1 == nd["to"])
        elif nd["t"] == "say":
            per[chap]["branch" if in_branch else "main"] += 1

    print("\n各幕統計")
    print(f"{'章節':<24}{'主線台詞':>8}{'分支台詞':>8}{'選項':>6}")
    tm = tb = tc = 0
    for title, s in per.items():
        print(f"{title:<24}{s['main']:>8}{s['branch']:>8}{s['choices']:>6}")
        tm += s["main"]; tb += s["branch"]; tc += s["choices"]
    print(f"{'合計':<24}{tm:>8}{tb:>8}{tc:>6}")

    # 一次遊玩實際會看到的台詞數（每題只走一個分支，取兩分支平均）
    path = tm
    for nd in nodes:
        if nd["t"] == "choice":
            lens = []
            for o in nd["opts"]:
                k = o["to"]; c = 0
                while nodes[k]["t"] != "goto":
                    c += nodes[k]["t"] == "say"; k += 1
                lens.append(c)
            path += sum(lens) / len(lens)
    print(f"一次遊玩約看到 {path:.0f} 句台詞（主線 {tm} ＋ 每題分支平均）")

    hi, lo = score_range(nodes)
    print(f"選項數：{tc}　好感度最高：{hi}　最低：{lo}")
    if tc != EXPECTED_CHOICES:
        problems.append(f"選項數是 {tc}，預期 {EXPECTED_CHOICES}")
    if hi != EXPECTED_MAX:
        problems.append(f"好感度最高分是 {hi}，預期 {EXPECTED_MAX}")
    if lo != EXPECTED_MIN:
        problems.append(f"好感度最低分是 {lo}，預期 {EXPECTED_MIN}")
    # 彩蛋表格要涵蓋所有可能分數
    for s in range(lo, hi + 1):
        if not any(e["min"] <= s <= e["max"] for e in eggs):
            problems.append(f"好感度 {s} 分沒有對應的彩蛋台詞")
    print("彩蛋台詞：" + "；".join(f"{e['min']}–{e['max']}{'（真愛）' if e['trueLove'] else ''}" for e in eggs))
    return problems


def main() -> int:
    try:
        lines = SRC.read_text(encoding="utf-8").splitlines()
        p = Parser(lines)
        p.run()
    except ScriptError as e:
        print(f"錯誤：{e}", file=sys.stderr)
        return 1

    nodes = p.nodes
    chapters = [{"n": nd["n"], "title": nd["title"], "at": i} for i, nd in enumerate(nodes) if nd["t"] == "chapter"]
    kiss_at = next((i for i, nd in enumerate(nodes) if nd["t"] == "fx" and nd["name"] == "kissCG"), None)
    hi, lo = score_range(nodes)
    story = {
        "title": "聖誕市集的明太子之戀",
        "nodes": nodes,
        "eggs": p.eggs,
        "chapters": chapters,
        "marks": {"kiss": kiss_at, "end": len(nodes) - 1},
        "scoreMax": hi,
        "scoreMin": lo,
        "names": {v: k for k, v in CHARACTERS.items()},
        "defaultExpr": {"lingling": "cold", "yurou": "happy", "villain": "creepy"},
    }
    js = ("// 這個檔案由 tools/parse_script.py 從 story/script.md 自動產生，請勿手動編輯。\n"
          "window.STORY = " + json.dumps(story, ensure_ascii=False, indent=1) + ";\n")
    OUT.write_text(js, encoding="utf-8")
    print(f"已輸出 {OUT.relative_to(ROOT)}（{len(nodes)} 個節點）")

    for w in p.warnings:
        print("警告：" + w)
    problems = print_stats(nodes, p.eggs)
    if problems:
        print("\n⚠ 數字對不上：")
        for x in problems:
            print("  - " + x)
        return 2
    print("\n數字核對無誤。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
