/*
 * Auto DDL 改版簡報 — 內容檔
 * 投影片上的所有文字都在這裡，改完重新整理 slides/index.html 即可。
 * 「demo」頁的畫面不是截圖，而是直接載入上一層的 index.html，並讀取同一份 data.js。
 * 換掉 data.js，畫面裡的系統、物件、版本就會跟著變成公司內部的資料。
 *
 * demo 頁的欄位：
 *   scene   要顯示哪一個畫面（見 README.md 的清單）
 *   params  選填。指定要用哪一筆資料，例如 { order: "9020" }、{ cid: "C1234" }；不填時自動挑選
 *   notes   右側說明。有 mark 的項目會在畫面上框出來並編號；沒有 mark 的只顯示文字
 *   box     畫面區塊的最大寬高（以 1920×1080 的投影片為準）
 */
window.DECK = {
  title: "Auto DDL 改版簡報",
  app: "../index.html",               // 原型的位置（相對於這個資料夾），一般不用改
  slides: [
    { type: "cover",
      top: "Auto DDL 改版說明 · 2026/11",
      title: "把 SOP 做進 Auto DDL",
      lead: "部署 stored procedure，不再靠人記得規則",
      stamps: ["開單", "檢查", "簽核", "執行", "結案"], current: 3,
      seal: ["平台核對", "CHECKED"] },

    { type: "statement",
      kicker: "為什麼要改",
      title: "退版退錯了，\n但每個人都照 SOP 做。",
      left:  { label: "A 廠原本", value: "2.1", note: "A 廠自己的版本" },
      arrow: "退版成 →",
      right: { label: "實際退到", value: "2.2", note: "其實是 B 廠的版本" },
      foot: "規則寫在文件裡，要靠人在對的時間想起來。" },

    { type: "principles",
      kicker: "核心想法",
      title: "SOP 不是一份文件，\n是系統的行為",
      items: [
        ["事實來自線上", "比對的是各廠資料庫裡實際的內容，不是記憶或文件"],
        ["平台帶入，不讓人選", "能自動決定的，畫面上就不給選項"],
        ["擋下時一定有出口", "每個擋下都告訴你原因和下一步"],
        ["每一步留下證據", "誰、何時、做了什麼，自動記錄"],
        ["例外也走流程", "緊急修正、退版、流程外修改都有固定的路"],
        ["步驟不比現在多", "少跨平台，多數動作一鍵完成"] ] },

    { type: "life",
      kicker: "一張單的一生",
      title: "五個階段，每一頁都有「下一步」",
      steps: [
        ["開單", "工程師", "平台帶入可選的檔案與 Change Platform 單"],
        ["檢查", "平台", "和各廠線上內容比對"],
        ["簽核", "主管", "看差異後簽核或駁回"],
        ["執行", "工程師", "逐個物件 Run，順序自己決定"],
        ["結案", "工程師", "填驗證結果，更新版本紀錄、回寫 Change Platform 單"] ],
      foot: "Junior 照「下一步」按，Senior 直接點表格。兩邊是同一個動作。" },

    { type: "divider",
      kicker: "實際操作",
      title: "從上傳檔案到退版，\n走一遍。",
      lead: "以下畫面直接載入原型，資料來自 data.js。" },

    { type: "demo", kicker: "1 · 上傳", title: "只能上傳，平台幫你看差異",
      scene: "upload", box: [1000, 770],
      notes: [
        { mark: "impact",  title: "會影響哪些廠", text: "放在 ALL 時，列出每個廠和線上差幾行" },
        { mark: "diff",    title: "逐行差異", text: "和目前版本比，改了什麼一眼看到" },
        { mark: "confirm", title: "確認後才能送 MR", text: "每個檔案都要勾「我已確認」" } ] },

    { type: "demo", kicker: "1 · 上傳", title: "傳成舊檔？直接擋下",
      scene: "old", box: [1000, 770],
      notes: [
        { mark: "block",  title: "和舊 Tag 完全相同", text: "擋下並寫明是哪一版，避免把舊檔帶上線" },
        { mark: "revert", title: "刻意恢復舊版要聲明", text: "勾選後才能送出，MR 和單子都會標示" },
        { title: "放錯廠會提醒", text: "內容和別廠版本相同時，提醒確認資料夾" } ] },

    { type: "demo", kicker: "2 · 審查", title: "送 MR，合併後自動打 Tag",
      scene: "mr", box: [1620, 300], stack: true,
      notes: [
        { mark: "review", title: "緊急修正由主管審", text: "勾「緊急修正」，主管在 Auto DDL 看差異後通過" },
        { title: "一般修改走 GitLab", text: "合併後平台自動遞增版號並打 Tag" },
        { title: "退版不用 MR", text: "退回部署前備份，不審內容" } ] },

    { type: "demo", kicker: "3 · 開單", title: "一個入口，平台帶入，人只決定順序",
      scene: "open", box: [880, 760],
      notes: [
        { mark: "cp",    title: "只列合法的 Change Platform 單", text: "這個 CID、這個廠、已核准、還沒過期的單" },
        { mark: "tree",  title: "檔案先和線上比對", text: "和線上相同的不能勾，別廠的資料夾直接隱藏" },
        { mark: "order", title: "排執行順序", text: "被依賴的物件排前面；資料表固定先執行" } ] },

    { type: "demo", kicker: "4 · 簽核", title: "主管簽核，看的是和線上的差異",
      scene: "sign", box: [1080, 560],
      notes: [
        { mark: "next", title: "下一步只給主管該做的事", text: "簽核或駁回；用 D Tag 上線會提醒" },
        { mark: "diff", title: "比對線上", text: "差異是和該廠實際內容比，不是和上一個 Tag" } ] },

    { type: "demo", kicker: "5 · 執行", title: "照下一步，或直接點任一列",
      scene: "order", box: [960, 740],
      notes: [
        { mark: "next", title: "下一步建議下一個物件", text: "照開單順序，Fail 的優先重跑" },
        { mark: "fail", title: "Fail 不會留下半套", text: "失敗時線上沒變，或已自動還原到這次執行前的內容" },
        { mark: "run",  title: "任一列都能單獨 Run", text: "跳過順序也可以，但會記進紀錄" } ] },

    { type: "demo", kicker: "5 · 執行", title: "被擋下時，一定有出口",
      scene: "blocked", box: [1080, 720],
      notes: [
        { mark: "block", title: "執行前檢查擋下", text: "線上被人改過，平台不覆蓋，什麼都沒變更" },
        { mark: "exit",  title: "出口就在旁邊", text: "以目前線上內容重新比對，送主管重新簽核" } ] },

    { type: "demo", kicker: "6 · 退版", title: "退回的是部署前的自動備份",
      scene: "rollback", box: [1000, 720],
      notes: [
        { mark: "target", title: "版本由平台帶出", text: "每次部署前自動備份線上正在跑的內容，不用選 Tag" },
        { mark: "cp",     title: "只選 Change Platform 單", text: "不審內容，主管簽核後照常執行" },
        { title: "只退一層", text: "要回到更早的版本，就重新上傳那一版，走一次新流程" } ] },

    { type: "demo", kicker: "6 · 退版", title: "線上被改過？例外也走流程",
      scene: "exception", box: [1080, 720],
      notes: [
        { mark: "choose", title: "明確選擇要退回哪一版", text: "最後部署的版本或部署前備份，平台不替人猜" },
        { mark: "reason", title: "一定要寫原因", text: "主管簽核時看得到；被覆蓋的內容完整存檔" } ] },

    { type: "duo", kicker: "7 · 證據", title: "每一步自動留下證據",
      items: [
        { scene: "log", marks: ["skip"], title: "單子的紀錄", text: "開單、比對、簽核、每次 Run，連「沒照順序」都記下" },
        { scene: "version", marks: ["rollback"], title: "版本現況", text: "各廠實際版本、流程外修改，退版也從這裡開始" } ] },

    { type: "list", kicker: "接下來", title: "還要一起決定的事",
      items: [
        "「我已確認差異」要記錄確認者與時間",
        "MR 實際由誰審查、在 GitLab 的哪個流程",
        "退版是否一定要 Change Platform 單與主管簽核",
        "流程外修改要不要定期掃描、主動通知",
        "資料表要不要提供還原與退版；Package 歸在程式物件還是另外處理",
        "正式版接 DBA API，取代原型的模擬結果" ] },

    { type: "end",
      title: "不靠人記得，\n靠系統做到。",
      lead: "原型：Auto DDL 離線版（index.html）",
      seal: ["平台核對", "CHECKED"] }
  ]
};
