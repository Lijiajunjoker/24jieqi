/* ============================================================
   全站公共脚本
   功能：移动端导航、今日节气、随机谚语、访客统计、
        节气按季节筛选、折叠面板“展开全部/收起全部”
   说明：所有 DOM 操作均在 DOMContentLoaded 之后执行，避免空指针。
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 工具：localStorage 安全封装 ---------- */
  const store = {
    get(key, fallback) {
      try {
        const v = window.localStorage.getItem(key);
        return v === null ? fallback : v;
      } catch (e) {
        return fallback; // 浏览器禁用本地存储时不报错
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
        return true;
      } catch (e) {
        return false;
      }
    },
    remove(key) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {
        /* 忽略 */
      }
    },
  };

  /* ---------- 1. 移动端导航开关 ---------- */
  function initNav() {
    const btn = document.querySelector(".nav-toggle");
    const list = document.querySelector(".nav-list");
    if (!btn || !list) return;

    btn.addEventListener("click", () => {
      const open = list.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "收起菜单" : "菜单";
    });

    // 点击导航链接后自动收起菜单（移动端）
    list.addEventListener("click", (e) => {
      if (e.target.tagName === "A" && list.classList.contains("is-open")) {
        list.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "菜单";
      }
    });
  }

  /* ---------- 2. 今日节气 ---------- */
  // 用“月份×100＋日期”得到可比较的数值，例如 3 月 21 日 → 321
  function termOfToday() {
    const now = new Date();
    const key = now.getMonth() * 100 + now.getDate();

    // 按公历日期排序：小寒(1月) … 大寒(1月) … 冬至(12月)
    const sorted = TERMS
      .map((t) => ({ term: t, key: t.start[0] * 100 + t.start[1] }))
      .sort((a, b) => a.key - b.key);

    // 取“开始日期不晚于今天”的最后一个节气
    let current = null;
    sorted.forEach((item) => {
      if (item.key <= key) current = item.term;
    });

    // 1 月 1 日至小寒前，仍属上一年最后一个节气“冬至”
    return current || TERMS[21];
  }

  function initToday() {
    const box = document.getElementById("today-box");
    if (!box) return;

    const term = termOfToday();
    box.innerHTML = "";
    const name = document.createElement("p");
    name.className = "today-name";
    name.textContent = term.name;

    const meta = document.createElement("p");
    meta.className = "today-meta";
    meta.textContent = "公历 " + term.date + " · " + term.seasonLabel();

    const desc = document.createElement("p");
    desc.className = "today-desc";
    desc.textContent = term.desc;

    box.append(name, meta, desc);
  }

  // 为数据补充季节中文（避免写死在 HTML 中）
  const SEASON_TEXT = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" };
  TERMS.forEach((t) => {
    t.seasonLabel = function () {
      return SEASON_TEXT[this.season] + "季";
    };
  });

  /* ---------- 3. 随机谚语 ---------- */
  function initProverb() {
    const btn = document.getElementById("proverb-btn");
    const out = document.getElementById("proverb-text");
    if (!btn || !out) return;

    let last = -1;
    btn.addEventListener("click", () => {
      let i = Math.floor(Math.random() * PROVERBS.length);
      if (i === last) i = (i + 1) % PROVERBS.length; // 避免连续重复
      last = i;
      out.textContent = "“" + PROVERBS[i] + "”";
    });
  }

  /* ---------- 4. 访客统计（localStorage） ---------- */
  function initVisitor() {
    const line = document.getElementById("visitor-line");
    if (!line) return;

    const count = parseInt(store.get("jieqi_visits", "0"), 10) + 1;
    store.set("jieqi_visits", String(count));

    const nick = store.get("jieqi_nickname", "");
    line.textContent = nick
      ? "欢迎回来，" + nick + "。这是你第 " + count + " 次访问本站。"
      : "这是你第 " + count + " 次访问本站，去留言页留下昵称吧。";
  }

  /* ---------- 5. 节气按季节筛选 ---------- */
  function initFilter() {
    const bar = document.querySelector(".filters");
    const items = document.querySelectorAll(".term");
    if (!bar || items.length === 0) return;

    bar.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;

      const season = btn.dataset.season;
      bar.querySelectorAll(".filter-btn").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });

      items.forEach((item) => {
        const show = season === "all" || item.dataset.season === season;
        item.hidden = !show;
      });
    });
  }

  /* ---------- 6. 折叠面板批量展开/收起 ---------- */
  function initAccordionTools() {
    const openBtn = document.getElementById("acc-open");
    const closeBtn = document.getElementById("acc-close");
    const list = document.querySelector(".acc-list");
    if (!list) return;

    if (openBtn) openBtn.addEventListener("click", () => {
      list.querySelectorAll("details").forEach((d) => (d.open = true));
    });
    if (closeBtn) closeBtn.addEventListener("click", () => {
      list.querySelectorAll("details").forEach((d) => (d.open = false));
    });
  }

  /* ---------- 7. 页脚年份 ---------- */
  function initYear() {
    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNav();
    initToday();
    initProverb();
    initVisitor();
    initFilter();
    initAccordionTools();
    initYear();
  });
})();
