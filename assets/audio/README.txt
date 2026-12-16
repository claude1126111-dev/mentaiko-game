BGM：這個資料夾是空的也能玩——遊戲會用 WebAudio 即時合成五首原創配樂。
想換成自己的音樂，就把 mp3 放進來，檔名固定，有放的那首會優先使用：

  jazz.mp3       第一幕　輕快爵士
  heartbeat.mp3  第二幕　心跳音效淡入（會慢慢淡入）
  guitar.mp3     第三幕　輕快吉他
  christmas.mp3  第四、五幕與結局　聖誕歌（第四幕「遠處傳來」會壓小聲）
  piano.mp3      第六、七幕　抒情鋼琴

放好之後執行一次：
  python tools/audio_manifest.py
它會更新 index.json。線上版（GitHub Pages）只看這份清單；
在本機（localhost / 127.0.0.1）測試時，不更新清單也會自動找到新放的 mp3。
