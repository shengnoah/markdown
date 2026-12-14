/* ============================================================
   站内搜索
   - 首次打开搜索时才加载 /search.json（懒加载，约 400KB）
   - 纯本地子串匹配：中文/英文/代码标识符一视同仁
   - 权重：小节标题 > 章节标题 > 正文
   - ↑↓ 选择、回车跳转、Esc 关闭、/ 快捷键打开
   ============================================================ */
(function () {
  'use strict';

  var overlay = document.getElementById('search-overlay');
  var input = document.getElementById('search-input');
  var results = document.getElementById('search-results');
  var openBtn = document.getElementById('nav-search-btn');
  var closeBtn = document.getElementById('search-close');

  if (!overlay || !input || !results) return;

  var INDEX = null;          // 索引数组
  var INDEX_LOADING = false; // 是否正在加载
  var activeIndex = -1;      // 键盘选中的条目
  var visibleItems = [];     // 当前渲染的条目（键盘导航用）
  var pendingQuery = null;   // 索引加载期间用户已输入的关键词

  // ---------- 索引懒加载 ----------
  function ensureIndex(cb) {
    if (INDEX) { cb(INDEX); return }
    if (INDEX_LOADING) return
    INDEX_LOADING = true;
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/search.json', true);
    xhr.onload = function () {
      try {
        INDEX = JSON.parse(xhr.responseText);
      } catch (e) {
        INDEX = [];
      }
      INDEX_LOADING = false;
      // 用户在索引加载完成前就输入了关键词：补一次渲染，避免第一次搜索扑空
      if (pendingQuery !== null) {
        var q = pendingQuery;
        pendingQuery = null;
        render(q);
      }
      if (cb) cb(INDEX);
    };
    xhr.onerror = function () {
      INDEX_LOADING = false;
      results.innerHTML = '<p class="search-item-empty">索引加载失败，请刷新页面重试。</p>';
    };
    xhr.send();
  }

  // ---------- 匹配与排序 ----------
  function escapeReg (s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function search(q) {
    if (!INDEX) return [];
    var needle = q.toLowerCase();
    var hits = [];
    for (var i = 0; i < INDEX.length; i++) {
      var e = INDEX[i];
      var score = 0;
      if (e.h && e.h.toLowerCase().indexOf(needle) >= 0) score += 10;
      if (e.title && e.title.toLowerCase().indexOf(needle) >= 0) score += 6;
      var textLower = e.text.toLowerCase();
      var pos = textLower.indexOf(needle);
      if (pos >= 0) score += 1;
      if (score > 0) {
        hits.push({ entry: e, score: score, pos: pos });
      }
    }
    hits.sort(function (a, b) { return b.score - a.score });
    return hits.slice(0, 20);
  }

  // ---------- 渲染 ----------
  function escHtml (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** 摘要：命中位置前后各 36 字符，关键词 <mark> */
  function snippet(text, q, pos) {
    var start = Math.max(0, pos - 36);
    var end = Math.min(text.length, pos + q.length + 72);
    var s = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
    var esc = escHtml(s);
    try {
      var re = new RegExp(escapeReg(escHtml(q)), 'g');
      return esc.replace(re, function (m) { return '<mark>' + m + '</mark>' });
    } catch (e) {
      return esc;
    }
  }

  function highlightIn(s, q) {
    var esc = escHtml(s);
    try {
      var re = new RegExp(escapeReg(escHtml(q)), 'g');
      return esc.replace(re, function (m) { return '<mark>' + m + '</mark>' });
    } catch (e) {
      return esc;
    }
  }

  function render(q) {
    visibleItems = [];
    activeIndex = -1;
    if (!q) {
      results.innerHTML = '<p class="search-hint">输入关键词，搜索三套教程与博客文章。支持中文、英文和代码标识符。</p>';
      return;
    }
    // 索引还没到：记下关键词，等索引加载完成后自动补一次渲染
    if (!INDEX) {
      pendingQuery = q;
      results.innerHTML = '<p class="search-item-empty">正在加载索引…</p>';
      return;
    }
    var hits = search(q);
    if (!hits.length) {
      results.innerHTML = '<p class="search-item-empty">没有找到与「' + escHtml(q) + '」相关的内容。</p>';
      return;
    }

    // 按来源分组，保持得分排序
    var html = [];
    var lastGroup = null;
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      var e = h.entry;
      if (e.t !== lastGroup) {
        html.push('<p class="search-group-title">' + escHtml(e.t) + '</p>');
        lastGroup = e.t;
      }
      var titleHtml = highlightIn(e.title, q);
      if (e.h) titleHtml += ' <span class="search-item-section">› ' + highlightIn(e.h, q) + '</span>';
      var snip = h.pos >= 0 ? snippet(e.text, q, h.pos) : '';
      html.push(
        '<a class="search-item" href="' + escHtml(e.url) + '" data-url="' + escHtml(e.url) + '">' +
        '<div class="search-item-title">' + titleHtml + '</div>' +
        (snip ? '<div class="search-item-snippet">' + snip + '</div>' : '') +
        '</a>'
      );
    }
    results.innerHTML = html.join('');
    visibleItems = Array.prototype.slice.call(results.querySelectorAll('.search-item'));
    if (visibleItems.length) setActive(0);
  }

  function setActive(idx) {
    for (var i = 0; i < visibleItems.length; i++) {
      visibleItems[i].classList.toggle('active', i === idx);
    }
    activeIndex = idx;
    if (visibleItems[idx] && visibleItems[idx].scrollIntoView) {
      visibleItems[idx].scrollIntoView({ block: 'nearest' });
    }
  }

  // ---------- 打开 / 关闭 ----------
  var lastFocus = null;

  function open() {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    // 下一帧再加 open 类，让透明度过渡生效
    requestAnimationFrame(function () {
      overlay.classList.add('open');
    });
    input.value = '';
    render('');
    input.focus();
    // 移动端：打开搜索时收起汉堡菜单，避免关掉搜索后菜单还挂在页面上
    var nav = document.getElementById('site-nav');
    if (nav) nav.classList.remove('open');
    ensureIndex(function () { /* 索引到了以后，输入时自然可用 */ });
  }

  function close() {
    overlay.classList.remove('open');
    // 等过渡结束再隐藏
    setTimeout(function () {
      overlay.hidden = true;
    }, 200);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---------- 事件 ----------
  if (openBtn) {
    openBtn.addEventListener('click', open);
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', close);
  }

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) close();
  });

  document.addEventListener('keydown', function (e) {
    // 快捷键：/ 打开（浮层关闭且焦点不在输入框时）
    if (e.key === '/' && overlay.hidden) {
      var tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        open();
      }
    }
    if (overlay.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (visibleItems.length) setActive(Math.min(activeIndex + 1, visibleItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (visibleItems.length) setActive(Math.max(activeIndex - 1, 0));
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0 && visibleItems[activeIndex]) {
        e.preventDefault();
        window.location.href = visibleItems[activeIndex].getAttribute('data-url');
      }
    }
  });

  // 点击结果后关闭浮层
  results.addEventListener('click', function () {
    close();
  });

  // 输入防抖 200ms
  var timer = null;
  input.addEventListener('input', function () {
    clearTimeout(timer);
    var q = input.value.trim();
    timer = setTimeout(function () { render(q) }, 200);
  });
})();
