// 這個檔案由 tools/parse_script.py 從 story/script.md 自動產生，請勿手動編輯。
window.STORY = {
 "title": "聖誕市集的明太子之戀",
 "nodes": [
  {
   "t": "chapter",
   "n": 1,
   "title": "第一幕：吃到飽餐廳",
   "bg": "restaurant",
   "ln": 29
  },
  {
   "t": "scene",
   "text": "吃到飽餐廳．晚上",
   "bg": "restaurant",
   "bgm": "jazz",
   "bgmVar": "",
   "bgmText": "輕快爵士",
   "ln": 31
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "十二月的晚上，我終於來到這間傳說中的吃到飽餐廳。",
   "inner": true,
   "ln": 33
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "生魚片、炙燒牛排、蟹腳、現烤披薩……還有一整排閃閃發亮的甜點櫃。",
   "inner": true,
   "ln": 35
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "哇——這裡是天堂吧！",
   "inner": false,
   "ln": 37
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "好，冷靜。用餐時間九十分鐘，戰略很重要。",
   "inner": true,
   "ln": 39
  },
  {
   "t": "choice",
   "n": 1,
   "q": "第一盤要先拿什麼？",
   "opts": [
    {
     "key": "A",
     "text": "先衝海鮮區，蟹腳和明太子烤干貝都要！",
     "score": 2,
     "to": 7
    },
    {
     "key": "B",
     "text": "先拿甜點，人生苦短，甜點先吃！",
     "score": 1,
     "to": 10
    }
   ],
   "ln": 41
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "明太子烤干貝！一次夾六個應該不算多吧？",
   "inner": false,
   "ln": 44
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "盤子堆成一座小山，我非常滿意。",
   "inner": true,
   "ln": 45
  },
  {
   "t": "goto",
   "to": 13
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "草莓蛋糕、焦糖布丁、馬卡龍……先吃甜的，胃才會打開！",
   "inner": false,
   "ln": 47
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "這是我獨門的開胃理論。",
   "inner": true,
   "ln": 48
  },
  {
   "t": "goto",
   "to": 13
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "第一盤、第二盤、第三盤……我吃得停不下來。",
   "inner": true,
   "ln": 52
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "吃到第五盤的時候，我感覺到一道視線。",
   "inner": true,
   "ln": 54
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "隔壁桌坐著一個女生。黑色長髮，五官精緻得像雜誌模特兒，表情卻冷若天仙。",
   "inner": true,
   "ln": 56
  },
  {
   "t": "say",
   "who": null,
   "name": "服務生",
   "expr": null,
   "text": "小姐，請問需要幫您收盤子嗎？",
   "inner": false,
   "ln": 58
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "cold",
   "text": "不用。",
   "inner": false,
   "ln": 60
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "好冷……服務生被凍得默默退了一步。",
   "inner": true,
   "ln": 62
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "可是，她為什麼一直看著我這邊？",
   "inner": true,
   "ln": 64
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "……該不會是我吃相太誇張了吧？",
   "inner": true,
   "ln": 66
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "shy",
   "text": "（小聲）沒關係，再吃一盤就好……",
   "inner": false,
   "ln": 68
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "我端著第六盤回到座位時，她站了起來，朝我走過來。",
   "inner": true,
   "ln": 70
  },
  {
   "t": "chapter",
   "n": 2,
   "title": "第二幕：冰山美人搭話",
   "bg": "restaurant",
   "ln": 72
  },
  {
   "t": "scene",
   "text": "同上",
   "bg": "restaurant",
   "bgm": "heartbeat",
   "bgmVar": "fadein",
   "bgmText": "心跳音效淡入",
   "ln": 74
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "cold",
   "text": "你一個人？",
   "inner": false,
   "ln": 76
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "scared",
   "text": "欸？對、對啊！",
   "inner": false,
   "ln": 78
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "cold",
   "text": "你吃了六盤。",
   "inner": false,
   "ln": 80
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "shy",
   "text": "你、你有在數喔？",
   "inner": false,
   "ln": 82
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "cold",
   "text": "我吃四盤就飽了。你比我還能吃。",
   "inner": false,
   "ln": 84
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她低頭看了看我的肚子，嘴角好像動了一下。",
   "inner": true,
   "ln": 86
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "肚子都凸出來了，是懷上我的孩子了嗎？",
   "inner": false,
   "ln": 88
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "……欸？",
   "inner": true,
   "ln": 90
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "欸欸欸欸欸？！",
   "inner": true,
   "ln": 92
  },
  {
   "t": "choice",
   "n": 2,
   "q": "要怎麼回答？",
   "opts": [
    {
     "key": "A",
     "text": "害羞地摸肚子：「才、才不是！這是明太子寶寶！」",
     "score": 1,
     "to": 35
    },
    {
     "key": "B",
     "text": "不甘示弱地回嘴：「那你要負責喔！」",
     "score": 2,
     "to": 38
    }
   ],
   "ln": 94
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "明太子寶寶。好，我記住了。",
   "inner": false,
   "ln": 97
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她笑了。那張冰塊一樣的臉，笑起來竟然像春天。",
   "inner": true,
   "ln": 98
  },
  {
   "t": "goto",
   "to": 41
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "……負責就負責。",
   "inner": false,
   "ln": 100
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她的耳朵紅了。原來冰山也會融化。",
   "inner": true,
   "ln": 101
  },
  {
   "t": "goto",
   "to": 41
  },
  {
   "t": "say",
   "who": null,
   "name": "服務生",
   "expr": null,
   "text": "（小聲）欸欸，那位鄺小姐笑了耶……她是我們店的常客，我第一次看到她笑。",
   "inner": false,
   "ln": 105
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "cold",
   "text": "你們很閒？",
   "inner": false,
   "ln": 107
  },
  {
   "t": "say",
   "who": null,
   "name": "服務生",
   "expr": null,
   "text": "沒、沒有！",
   "inner": false,
   "ln": 109
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "噗——你對別人好兇喔。",
   "inner": false,
   "ln": 111
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "對你不會。",
   "inner": false,
   "ln": 113
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "心臟漏跳了一拍。這種話是可以這樣隨口說的嗎？",
   "inner": true,
   "ln": 115
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "我叫鄺玲玲。可以坐這裡嗎？",
   "inner": false,
   "ln": 117
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "當然可以！我叫語柔，語言的語，溫柔的柔！",
   "inner": false,
   "ln": 119
  },
  {
   "t": "chapter",
   "n": 3,
   "title": "第三幕：明太子同好",
   "bg": "restaurant",
   "ln": 121
  },
  {
   "t": "scene",
   "text": "同上",
   "bg": "restaurant",
   "bgm": "guitar",
   "bgmVar": "",
   "bgmText": "輕快吉他",
   "ln": 123
  },
  {
   "t": "choice",
   "n": 3,
   "q": "要請玲玲吃什麼？",
   "opts": [
    {
     "key": "A",
     "text": "把明太子烤干貝推過去：「這個超好吃，分你！」",
     "score": 2,
     "to": 52
    },
    {
     "key": "B",
     "text": "「我幫你去拿一盤！」",
     "score": 1,
     "to": 55
    }
   ],
   "ln": 125
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "surprised",
   "text": "……你竟然願意分出明太子。",
   "inner": false,
   "ln": 128
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "好吃的東西，要一起吃才會更好吃嘛！",
   "inner": false,
   "ln": 129
  },
  {
   "t": "goto",
   "to": 59
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "我衝去餐台，回來時端了滿滿一盤……全是我自己想吃的。",
   "inner": true,
   "ln": 131
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "這盤是你想吃的吧。",
   "inner": false,
   "ln": 132
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "shy",
   "text": "被、被發現了……",
   "inner": false,
   "ln": 133
  },
  {
   "t": "goto",
   "to": 59
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "你最喜歡吃什麼？",
   "inner": false,
   "ln": 137
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "明太子！",
   "inner": false,
   "ln": 139
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "surprised",
   "text": "……我也是。",
   "inner": false,
   "ln": 141
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "真的假的！明太子義大利麵？",
   "inner": false,
   "ln": 143
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "明太子法國麵包。",
   "inner": false,
   "ln": 145
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": null,
   "text": "明太子玉子燒！",
   "inner": false,
   "ln": 147
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "明太子烤飯糰。",
   "inner": false,
   "ln": 149
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "明太子馬鈴薯沙拉！",
   "inner": false,
   "ln": 151
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "明太子起司烤年糕。",
   "inner": false,
   "ln": 153
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "我們像在玩接龍，越接越餓。明明剛吃完六盤。",
   "inner": true,
   "ln": 155
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "跟你說一個我的祕密早餐！",
   "inner": false,
   "ln": 157
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "滿福堡，夾一顆水煮蛋，再淋上滿滿的明太子醬！",
   "inner": false,
   "ln": 159
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "surprised",
   "text": "水煮蛋？不是煎蛋？",
   "inner": false,
   "ln": 161
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "水煮蛋切開，半熟的蛋黃流出來，跟明太子醬混在一起……鹹鹹的、滑滑的，咬下去整個嘴巴都在跳舞！",
   "inner": false,
   "ln": 163
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "說完我才發現自己太激動了，口水差點流下來。",
   "inner": true,
   "ln": 165
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "……你講到吃的時候，眼睛會發光。",
   "inner": false,
   "ln": 167
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "shy",
   "text": "有、有嗎？",
   "inner": false,
   "ln": 169
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "有。很好看。",
   "inner": false,
   "ln": 171
  },
  {
   "t": "choice",
   "n": 4,
   "q": "要怎麼回應？",
   "opts": [
    {
     "key": "A",
     "text": "「你笑起來也很好看，應該多笑一點。」",
     "score": 2,
     "to": 78
    },
    {
     "key": "B",
     "text": "「那……明天早上我做一份給你吃？」",
     "score": 1,
     "to": 82
    }
   ],
   "ln": 173
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "……我很少笑。大家都說我很冷。",
   "inner": false,
   "ln": 176
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "那以後跟我在一起的時候，我就負責讓你一直笑！",
   "inner": false,
   "ln": 177
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "說好了。",
   "inner": false,
   "ln": 178
  },
  {
   "t": "goto",
   "to": 86
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "surprised",
   "text": "明天早上？",
   "inner": false,
   "ln": 180
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "scared",
   "text": "不、不是那個意思！我是說下次！下次啦！",
   "inner": false,
   "ln": 181
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "我等你的下次。",
   "inner": false,
   "ln": 182
  },
  {
   "t": "goto",
   "to": 86
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "我們從明太子聊到鹹酥雞，從鹹酥雞聊到哪間火鍋的湯頭最好喝。",
   "inner": true,
   "ln": 186
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "不知不覺，桌上的空盤疊得比我們的頭還高。",
   "inner": true,
   "ln": 188
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "這個冷冰冰的人，在我面前一直在笑。",
   "inner": true,
   "ln": 190
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "而我，好像越來越喜歡看她笑了。",
   "inner": true,
   "ln": 192
  },
  {
   "t": "chapter",
   "n": 4,
   "title": "第四幕：聖誕市集邀約",
   "bg": "door",
   "ln": 194
  },
  {
   "t": "scene",
   "text": "餐廳門口．夜，街上掛滿聖誕燈",
   "bg": "door",
   "bgm": "christmas",
   "bgmVar": "distant",
   "bgmText": "遠處傳來聖誕歌",
   "ln": 196
  },
  {
   "t": "say",
   "who": null,
   "name": "廣播",
   "expr": null,
   "text": "親愛的顧客您好，本餐廳用餐時間剩下十分鐘。",
   "inner": false,
   "ln": 198
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "scared",
   "text": "什麼！甜點我還有三種沒吃到！",
   "inner": false,
   "ln": 200
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "……你真的很可愛。",
   "inner": false,
   "ln": 202
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "我們一起走出餐廳。冷風吹過來，街道另一頭傳來聖誕歌和熱鬧的人聲。",
   "inner": true,
   "ln": 204
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "語柔。",
   "inner": false,
   "ln": 206
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": null,
   "text": "嗯？",
   "inner": false,
   "ln": 208
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "附近廣場有聖誕市集，聽說有一棵很大的聖誕樹。",
   "inner": false,
   "ln": 210
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "……要不要跟我一起去？",
   "inner": false,
   "ln": 212
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她說話的時候沒有看我，手指緊緊捏著包包的背帶。原來冰山美人緊張起來，是這個樣子。",
   "inner": true,
   "ln": 214
  },
  {
   "t": "choice",
   "n": 5,
   "q": "要怎麼回答？",
   "opts": [
    {
     "key": "A",
     "text": "「好！馬上出發！」",
     "score": 2,
     "to": 102
    },
    {
     "key": "B",
     "text": "「嗯……市集有賣好吃的嗎？」",
     "score": 1,
     "to": 105
    }
   ],
   "ln": 216
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "surprised",
   "text": "這麼快就答應？",
   "inner": false,
   "ln": 219
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "因為是你約我呀！",
   "inner": false,
   "ln": 220
  },
  {
   "t": "goto",
   "to": 109
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "有烤香腸、熱紅酒、烤棉花糖，還有一攤明太子烤飯糰。",
   "inner": false,
   "ln": 222
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "走！現在就走！",
   "inner": false,
   "ln": 223
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "……果然。",
   "inner": false,
   "ln": 224
  },
  {
   "t": "goto",
   "to": 109
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "吃到飽之後還有第二攤，而且是跟她一起。",
   "inner": true,
   "ln": 228
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "今天，真的太幸福了。",
   "inner": true,
   "ln": 230
  },
  {
   "t": "chapter",
   "n": 5,
   "title": "第五幕：市集散步、十指緊扣、信天翁娃娃",
   "bg": "market",
   "ln": 232
  },
  {
   "t": "scene",
   "text": "聖誕市集．夜，木頭小屋攤位掛滿燈串",
   "bg": "market",
   "bgm": "christmas",
   "bgmVar": "",
   "bgmText": "鈴鐺聖誕歌",
   "ln": 234
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "市集裡滿滿都是人。空氣裡混著肉桂、熱紅酒和烤香腸的味道。",
   "inner": true,
   "ln": 236
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "玲玲你看！那邊有烤棉花糖！還有熱可可！",
   "inner": false,
   "ln": 238
  },
  {
   "t": "choice",
   "n": 6,
   "q": "要先吃哪一個？",
   "opts": [
    {
     "key": "A",
     "text": "烤棉花糖！",
     "score": 1,
     "to": 116
    },
    {
     "key": "B",
     "text": "熱可可，買兩杯，一人一杯！",
     "score": 2,
     "to": 120
    }
   ],
   "ln": 240
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "外面焦焦的，裡面軟綿綿～好燙好燙！",
   "inner": false,
   "ln": 243
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "嘴角沾到了。",
   "inner": false,
   "ln": 244
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她伸出手指，輕輕幫我擦掉。指尖好冰，可是我的臉好燙。",
   "inner": true,
   "ln": 245
  },
  {
   "t": "goto",
   "to": 124
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "來，一人一杯！這樣手就不會冷了！",
   "inner": false,
   "ln": 247
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "你自己還沒喝，就先想到我。",
   "inner": false,
   "ln": 248
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她捧著杯子的樣子暖暖的，一點都不像冰山。",
   "inner": true,
   "ln": 249
  },
  {
   "t": "goto",
   "to": 124
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "人潮越來越擠，我差點被人群沖散。",
   "inner": true,
   "ln": 253
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "語柔。",
   "inner": false,
   "ln": 255
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她握住了我的手。",
   "inner": true,
   "ln": 257
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "然後，她的手指一根一根滑進我的指縫——十指緊扣。",
   "inner": true,
   "fx": [
    "pinkGlow"
   ],
   "ln": 259
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "……人太多了，怕你走丟。",
   "inner": false,
   "ln": 261
  },
  {
   "t": "choice",
   "n": 7,
   "q": "要怎麼反應？",
   "opts": [
    {
     "key": "A",
     "text": "用力回握：「那你要一直牽著喔。」",
     "score": 2,
     "to": 130
    },
    {
     "key": "B",
     "text": "害羞地低下頭，但沒有放開",
     "score": 1,
     "to": 132
    }
   ],
   "ln": 263
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "嗯。不放。",
   "inner": false,
   "ln": 266
  },
  {
   "t": "goto",
   "to": 136
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "我不敢看她，只能盯著地上的影子。兩個影子的手牽在一起。",
   "inner": true,
   "ln": 268
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "你耳朵好紅。",
   "inner": false,
   "ln": 269
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "shy",
   "text": "是、是天氣太冷啦！",
   "inner": false,
   "ln": 270
  },
  {
   "t": "goto",
   "to": 136
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "經過一個娃娃攤的時候，我停下了腳步。",
   "inner": true,
   "ln": 274
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "哇……好軟……",
   "inner": false,
   "ln": 276
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "架上有一隻白色大鳥娃娃，圓滾滾的身體，長長的翅膀，豆豆眼看起來呆呆的。",
   "inner": true,
   "ln": 278
  },
  {
   "t": "say",
   "who": null,
   "name": "攤販老闆",
   "expr": null,
   "text": "這是信天翁喔！全市集只剩這一隻了！",
   "inner": false,
   "fx": [
    "itemAlbatross"
   ],
   "ln": 280
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "老闆，這個我要。",
   "inner": false,
   "ln": 282
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "scared",
   "text": "欸？",
   "inner": false,
   "ln": 284
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "送你。你看它的眼神，跟看明太子的時候一模一樣。",
   "inner": false,
   "ln": 286
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "我抱住它，軟綿綿的，還留著一點玲玲手心的溫度。",
   "inner": true,
   "ln": 288
  },
  {
   "t": "choice",
   "n": 8,
   "q": "抱著信天翁娃娃，你會？",
   "opts": [
    {
     "key": "A",
     "text": "把臉埋進娃娃：「好軟喔……我要每天抱著它睡覺！」",
     "score": 1,
     "to": 145
    },
    {
     "key": "B",
     "text": "「我要幫它取名叫『明太子』！」",
     "score": 2,
     "to": 148
    }
   ],
   "ln": 290
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "……有點羨慕它。",
   "inner": false,
   "ln": 293
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "shy",
   "text": "你、你說什麼啦！",
   "inner": false,
   "ln": 294
  },
  {
   "t": "goto",
   "to": 152
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "一隻叫明太子的信天翁。",
   "inner": false,
   "ln": 296,
   "fx": [
    "albatrossNamed"
   ]
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "這樣每次抱著它，我就會想起今天！",
   "inner": false,
   "ln": 297
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "我也會記得今天。",
   "inner": false,
   "ln": 298
  },
  {
   "t": "goto",
   "to": 152
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "再往前走一點，就是聖誕樹了。",
   "inner": false,
   "ln": 302
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她的聲音，好像比剛才更緊張了。",
   "inner": true,
   "ln": 304
  },
  {
   "t": "chapter",
   "n": 6,
   "title": "第六幕：聖誕樹下的不速之客",
   "bg": "tree",
   "ln": 306
  },
  {
   "t": "scene",
   "text": "廣場中央．巨大聖誕樹",
   "bg": "tree",
   "bgm": "piano",
   "bgmVar": "",
   "bgmText": "抒情鋼琴",
   "ln": 308
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "sparkle",
   "text": "好漂亮……",
   "inner": false,
   "ln": 310
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "好幾層樓高的聖誕樹，掛滿金色和紅色的燈球，樹頂的星星亮得像真的一樣。",
   "inner": true,
   "ln": 312
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "語柔，我有話想跟你說。",
   "inner": false,
   "ln": 314
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "今天在餐廳看到你的時候，我就……",
   "inner": false,
   "ln": 316
  },
  {
   "t": "say",
   "who": "villain",
   "name": "？？？",
   "expr": null,
   "text": "嘿嘿嘿～妹妹～",
   "inner": false,
   "silhouette": true,
   "ln": 318
  },
  {
   "t": "fx",
   "name": "bgmStop",
   "text": "BGM 戛然而止",
   "ln": 320
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "一個陌生的女人突然擠進我們中間。她咧著嘴笑，眼神色瞇瞇的，讓我全身起雞皮疙瘩。",
   "inner": true,
   "ln": 322
  },
  {
   "t": "fx",
   "name": "bgm",
   "bgm": "villain",
   "bgmVar": "",
   "text": "BGM：猥瑣又滑稽的反派配樂",
   "ln": 324
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "creepy",
   "text": "妹妹一個人嗎？抱著娃娃好可愛喔～姐姐在旁邊觀察你很久了喔。",
   "inner": false,
   "ln": 326
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "scared",
   "text": "我、我不是一個人……",
   "inner": false,
   "ln": 328
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "creepy",
   "text": "哎唷，連聲音都好甜！讓姐姐聞聞看，你是不是也是甜的～嘶——",
   "inner": false,
   "ln": 330
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "smug",
   "text": "走嘛走嘛，姐姐家有暖爐、有被窩，今晚陪姐姐一起過聖誕節嘛～嘿嘿嘿。",
   "inner": false,
   "ln": 332
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她一把抓住我的手腕，用力把我往人群外拉。",
   "inner": true,
   "ln": 334
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "scared",
   "text": "放開我！",
   "inner": false,
   "ln": 336
  },
  {
   "t": "choice",
   "n": 9,
   "q": "要怎麼辦？",
   "opts": [
    {
     "key": "A",
     "text": "掙脫她的手，抱緊信天翁躲到玲玲身後",
     "score": 2,
     "to": 171
    },
    {
     "key": "B",
     "text": "大聲說：「我不認識你！請你走開！」",
     "score": 1,
     "to": 174
    }
   ],
   "ln": 338
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "我用力甩開她，躲到玲玲背後。玲玲的背，好可靠。",
   "inner": true,
   "ln": 341
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "smug",
   "text": "躲什麼嘛～姐姐又不會吃了你～",
   "inner": false,
   "ln": 342
  },
  {
   "t": "goto",
   "to": 177
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "smug",
   "text": "生氣的樣子也好可愛～姐姐更喜歡了！",
   "inner": false,
   "ln": 344
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她又伸手過來，這次想抓我的肩膀——",
   "inner": true,
   "ln": 345
  },
  {
   "t": "goto",
   "to": 177
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "fierce",
   "text": "手，拿開。",
   "inner": false,
   "ln": 349
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "玲玲的聲音，比我在餐廳聽到的還要冷一百倍。",
   "inner": true,
   "ln": 351
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "smug",
   "text": "你誰啊？想一起來嗎？姐姐兩個都可以喔～",
   "inner": false,
   "ln": 353
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "下一秒，玲玲扣住她的手臂，一個轉身——",
   "inner": true,
   "ln": 355
  },
  {
   "t": "fx",
   "name": "throw",
   "text": "畫面震動｜音效：碰！",
   "ln": 357
  },
  {
   "t": "fx",
   "name": "bgm",
   "bgm": null,
   "cut": true,
   "text": "BGM 隨著摔落聲瞬間停止",
   "ln": 359
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "過肩摔！噁女亘整個人被摔在地上，周圍的人全都看傻了。",
   "inner": true,
   "ln": 361
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "fierce",
   "text": "誰准你動我的女人。",
   "inner": false,
   "fx": [
    "focusLines"
   ],
   "ln": 363
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "……「我的女人」？",
   "inner": true,
   "ln": 365
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "心跳聲大到我以為整個廣場都聽得見。",
   "inner": true,
   "ln": 367
  },
  {
   "t": "fx",
   "name": "bgm",
   "bgm": "villain",
   "bgmVar": "fast",
   "text": "BGM：反派配樂再次響起（加快，慌亂又滑稽）",
   "ln": 369
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "rage",
   "text": "痛痛痛……你、你們這些女人怎麼這麼不知好歹！",
   "inner": false,
   "ln": 371
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "rage",
   "text": "我隨便搭訕都有人理我好不好！是你們沒眼光！",
   "inner": false,
   "ln": 373
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "rage",
   "text": "哼！抱個醜鳥娃娃還裝清純，我才看不上咧！我去找下一個！",
   "inner": false,
   "ln": 375
  },
  {
   "t": "say",
   "who": null,
   "name": "路人",
   "expr": null,
   "text": "……要不要報警啊？",
   "inner": false,
   "ln": 377
  },
  {
   "t": "say",
   "who": "villain",
   "name": "噁女亘",
   "expr": "rage",
   "text": "看什麼看！沒看過美女跌倒喔！",
   "inner": false,
   "ln": 379
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她狼狽地爬起來，撞歪了熱紅酒攤的招牌，一路碎碎念地消失在人群裡。",
   "inner": true,
   "fx": [
    "villainExit"
   ],
   "ln": 381
  },
  {
   "t": "fx",
   "name": "bgm",
   "bgm": "piano",
   "bgmVar": "fadein",
   "text": "BGM：抒情鋼琴（淡入）",
   "ln": 383
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "語柔，你還好嗎？有沒有受傷？",
   "inner": false,
   "ln": 385
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "moved",
   "text": "我沒事……玲玲，你好帥。",
   "inner": false,
   "ln": 387
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "……柔道社。練了八年。",
   "inner": false,
   "ln": 389
  },
  {
   "t": "chapter",
   "n": 7,
   "title": "第七幕：告白與初雪",
   "bg": "tree",
   "ln": 391
  },
  {
   "t": "scene",
   "text": "聖誕樹下",
   "bg": "tree",
   "bgm": "piano",
   "bgmVar": "",
   "bgmText": "抒情鋼琴重新響起",
   "ln": 393
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "圍觀的人群慢慢散去，聖誕樹的燈光又溫柔地亮了起來。",
   "inner": true,
   "ln": 395
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": null,
   "text": "剛才的話，被打斷了。",
   "inner": false,
   "ln": 397
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "我重新說一次。",
   "inner": false,
   "ln": 399
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她深吸一口氣，握住我的雙手。",
   "inner": true,
   "ln": 401
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "我以前覺得，吃飯只是為了活下去。",
   "inner": false,
   "ln": 403
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "可是今天看你吃東西的樣子，我第一次覺得，原來一頓飯可以這麼幸福。",
   "inner": false,
   "ln": 405
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "我對所有人都很冷，因為我一直不知道，要把笑容留給誰。",
   "inner": false,
   "ln": 407
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "現在我知道了。",
   "inner": false,
   "ln": 409
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "語柔，我想把以後的每一個早晨都給你。",
   "inner": false,
   "ln": 411
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "每天早上幫你做滿福堡，夾一顆剛剛好的醣心水煮蛋，淋上滿滿的明太子醬。",
   "inner": false,
   "ln": 413
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "你負責吃得很開心，我負責看著你笑。一輩子都這樣。",
   "inner": false,
   "ln": 415
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "gentle",
   "text": "我喜歡你。跟我在一起，好嗎？",
   "inner": false,
   "ln": 417
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "眼淚不知道什麼時候掉了下來。",
   "inner": true,
   "ln": 419
  },
  {
   "t": "choice",
   "n": 10,
   "q": "你的回答是？",
   "opts": [
    {
     "key": "A",
     "text": "「我願意。」",
     "score": 2,
     "to": 214
    },
    {
     "key": "B",
     "text": "「笨蛋，我早就在等你這句話了。」",
     "score": 2,
     "to": 217
    }
   ],
   "ln": 421
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "……謝謝你。",
   "inner": false,
   "ln": 424
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她笑了，是我今天看過最好看的一次。",
   "inner": true,
   "ln": 425
  },
  {
   "t": "goto",
   "to": 221
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "surprised",
   "text": "早就？",
   "inner": false,
   "ln": 427
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "shy",
   "text": "從你問我是不是懷了你的孩子開始。",
   "inner": false,
   "ln": 428
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "……那句話，我在心裡練習了很久。",
   "inner": false,
   "ln": 429
  },
  {
   "t": "goto",
   "to": 221
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "玲玲輕輕捧起我的臉。",
   "inner": true,
   "ln": 433
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她越靠越近，近到我能看見她睫毛上反射的燈光。",
   "inner": true,
   "ln": 435
  },
  {
   "t": "fx",
   "name": "kissCG",
   "text": "畫面淡白，接親吻 CG",
   "ln": 437
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "她吻了我。很輕、很溫柔，帶著一點熱可可的甜味。",
   "inner": true,
   "ln": 439
  },
  {
   "t": "say",
   "who": null,
   "name": null,
   "expr": null,
   "text": "雪花緩緩飄落……",
   "inner": true,
   "fx": [
    "snow"
   ],
   "ln": 441
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "surprised",
   "text": "啊……下雪了。",
   "inner": false,
   "fx": [
    "cgEnd"
   ],
   "ln": 443
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "嗯。今年的第一場雪。",
   "inner": false,
   "ln": 445
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "雪花落在聖誕樹上，落在信天翁娃娃上，落在我們十指緊扣的手上。",
   "inner": true,
   "ln": 447
  },
  {
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "聖誕歌又響了起來，整個市集亮晶晶的，像一個不會醒的夢。",
   "inner": true,
   "ln": 449
  },
  {
   "t": "say",
   "who": "yurou",
   "name": "語柔",
   "expr": "happy",
   "text": "玲玲，明天早上……",
   "inner": false,
   "ln": 451
  },
  {
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "滿福堡、水煮蛋、明太子醬。我記住了。",
   "inner": false,
   "ln": 453
  },
  {
   "t": "end"
  }
 ],
 "eggs": [
  {
   "min": 18,
   "max": 20,
   "trueLove": true,
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "shy",
   "text": "其實……在餐廳看到你的第一眼，我就決定了。",
   "inner": false,
   "ln": 467
  },
  {
   "min": 14,
   "max": 17,
   "trueLove": false,
   "t": "say",
   "who": "lingling",
   "name": "鄺玲玲",
   "expr": "smile",
   "text": "明年聖誕節，我們再來這棵樹下。",
   "inner": false,
   "ln": 468
  },
  {
   "min": 11,
   "max": 13,
   "trueLove": false,
   "t": "say",
   "who": "yurou",
   "name": null,
   "expr": null,
   "text": "今天吃了好多好吃的，不過最甜的，還是玲玲。",
   "inner": true,
   "ln": 469
  }
 ],
 "chapters": [
  {
   "n": 1,
   "title": "第一幕：吃到飽餐廳",
   "at": 0
  },
  {
   "n": 2,
   "title": "第二幕：冰山美人搭話",
   "at": 23
  },
  {
   "n": 3,
   "title": "第三幕：明太子同好",
   "at": 49
  },
  {
   "n": 4,
   "title": "第四幕：聖誕市集邀約",
   "at": 90
  },
  {
   "n": 5,
   "title": "第五幕：市集散步、十指緊扣、信天翁娃娃",
   "at": 111
  },
  {
   "n": 6,
   "title": "第六幕：聖誕樹下的不速之客",
   "at": 154
  },
  {
   "n": 7,
   "title": "第七幕：告白與初雪",
   "at": 198
  }
 ],
 "marks": {
  "kiss": 223,
  "end": 232
 },
 "scoreMax": 20,
 "scoreMin": 11,
 "names": {
  "yurou": "語柔",
  "lingling": "鄺玲玲",
  "villain": "噁女亘"
 },
 "defaultExpr": {
  "lingling": "cold",
  "yurou": "happy",
  "villain": "creepy"
 }
};
