/* ============================================================
   留言页脚本
   功能：表单校验、localStorage 本地保存与读取、留言墙渲染
   说明：key 命名统一用 jieqi_ 前缀；刷新页面后数据仍然有效。
   ============================================================ */
(function () {
  "use strict";

  const KEY_NICK = "jieqi_nickname";
  const KEY_MSGS = "jieqi_messages";
  const KEY_COLOR = "jieqi_color";

  /* ---------- 安全读写 localStorage ---------- */
  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }
  function readText(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function writeText(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      /* 忽略：隐私模式下可能不可写 */
    }
  }

  /* ---------- 工具 ---------- */
  const $ = (sel) => document.querySelector(sel);

  function setError(input, message) {
    const tip = document.getElementById(input.id + "-error");
    if (tip) tip.textContent = message || "";
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  /* ---------- 1. 实时联动：满意度、字数、颜色 ---------- */
  function initLive() {
    const range = $("#satisfaction");
    const output = $("#satisfaction-out");
    if (range && output) {
      const sync = () => (output.textContent = range.value + " 星");
      range.addEventListener("input", sync);
      sync();
    }

    const msg = $("#message");
    const counter = $("#char-count");
    if (msg && counter) {
      const count = () => (counter.textContent = msg.value.length + " / 200");
      msg.addEventListener("input", count);
      count();
    }

    const color = $("#fav-color");
    const preview = $("#color-preview");
    if (color && preview) {
      const paint = () => (preview.textContent = color.value);
      color.addEventListener("input", () => {
        paint();
        writeText(KEY_COLOR, color.value);
      });
      paint();
    }
  }

  /* ---------- 2. 表单校验 ---------- */
  function validate(form) {
    let ok = true;

    const nick = $("#nickname");
    const nickLen = nick.value.trim().length;
    if (nickLen === 0) {
      setError(nick, "请填写昵称");
      ok = false;
    } else if (nickLen < 2 || nickLen > 10) {
      setError(nick, "昵称长度应为 2—10 个字符");
      ok = false;
    } else {
      setError(nick, "");
    }

    const email = $("#email");
    if (!email.value.trim()) {
      setError(email, "请填写邮箱");
      ok = false;
    } else if (!email.checkValidity()) {
      setError(email, "邮箱格式不正确，例如 name@example.com");
      ok = false;
    } else {
      setError(email, "");
    }

    const phone = $("#phone");
    if (phone.value.trim() && !phone.checkValidity()) {
      setError(phone, "手机号格式不正确，可填 11 位数字");
      ok = false;
    } else {
      setError(phone, "");
    }

    const season = $("#season");
    if (!season.value) {
      setError(season, "请选择你喜欢的季节");
      ok = false;
    } else {
      setError(season, "");
    }

    const agree = $("#agree");
    if (!agree.checked) {
      setError(agree, "请先勾选同意本机保存");
      ok = false;
    } else {
      setError(agree, "");
    }

    const message = $("#message");
    const len = message.value.trim().length;
    if (len === 0) {
      setError(message, "请写几句留言");
      ok = false;
    } else if (len < 10) {
      setError(message, "留言至少 10 个字");
      ok = false;
    } else if (len > 200) {
      setError(message, "留言不超过 200 个字");
      ok = false;
    } else {
      setError(message, "");
    }

    return ok;
  }

  /* ---------- 3. 本地保存与读取 ---------- */
  function saveRecord(form) {
    const record = {
      nickname: $("#nickname").value.trim(),
      email: $("#email").value.trim(),
      season: $("#season").value,
      term: $("#fav-term").value.trim(),
      satisfaction: Number($("#satisfaction").value),
      message: $("#message").value.trim(),
      time: new Date().toISOString().slice(0, 10),
    };

    // 1) 记住昵称与颜色，下次进入自动带出
    writeText(KEY_NICK, record.nickname);
    writeText(KEY_COLOR, $("#fav-color").value);

    // 2) 追加到留言墙（最多保留 20 条，新的在前）
    const list = readJSON(KEY_MSGS, []);
    list.unshift(record);
    writeJSON(KEY_MSGS, list.slice(0, 20));
  }

  function loadRecord() {
    const nick = $("#nickname");
    const saved = readText(KEY_NICK, "");
    if (nick && saved) nick.value = saved;

    const color = $("#fav-color");
    const savedColor = readText(KEY_COLOR, "");
    if (color && savedColor) color.value = savedColor;
  }

  /* ---------- 4. 留言墙与统计 ---------- */
  function renderWall() {
    const wall = $("#msg-wall");
    const statMsg = $("#stat-messages");
    if (!wall) return;

    const list = readJSON(KEY_MSGS, []);
    wall.innerHTML = "";

    if (list.length === 0) {
      const li = document.createElement("li");
      li.textContent = "还没有留言，写下第一条吧。";
      wall.appendChild(li);
    } else {
      list.forEach((item) => {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = item.nickname + "：";
        const time = document.createElement("time");
        time.textContent = item.time + " · " + item.season + "季";
        li.append(strong, item.message, time);
        wall.appendChild(li);
      });
    }

    if (statMsg) statMsg.textContent = String(list.length);
    const statNick = $("#stat-nick");
    if (statNick) {
      statNick.textContent = readText(KEY_NICK, "访客");
    }
  }

  function initClear() {
    const btn = $("#clear-btn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      if (!window.confirm("确定要清空本机保存的昵称和留言吗？")) return;
      try {
        window.localStorage.removeItem(KEY_NICK);
        window.localStorage.removeItem(KEY_MSGS);
        window.localStorage.removeItem(KEY_COLOR);
      } catch (e) {
        /* 忽略 */
      }
      renderWall();
      const msg = $("#form-msg");
      if (msg) {
        msg.className = "form-msg";
        msg.textContent = "本地记录已清空。";
      }
    });
  }

  /* ---------- 5. 提交 ---------- */
  function initSubmit() {
    const form = $("#msg-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault(); // 阻止跳转，改为本地保存
      const msg = $("#form-msg");

      if (!validate(form)) {
        msg.className = "form-msg err";
        msg.textContent = "请按提示修正后再提交。";
        const firstBad = form.querySelector('[aria-invalid="true"]');
        if (firstBad) firstBad.focus();
        return;
      }

      saveRecord(form);
      renderWall();

      msg.className = "form-msg ok";
      msg.textContent = "已保存到本机，感谢你的留言！";
      form.reset();
      loadRecord(); // 重新带出昵称与颜色
      const counter = $("#char-count");
      if (counter) counter.textContent = "0 / 200";
      const range = $("#satisfaction");
      const output = $("#satisfaction-out");
      if (range && output) output.textContent = range.value + " 星";
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    loadRecord();
    initLive();
    renderWall();
    initClear();
    initSubmit();
  });
})();
