// Typora theme scripts
(function () {
  // Sticky header shadow
  var header = document.getElementById('site-header');
  window.addEventListener('scroll', function () {
    if (window.scrollY > 10) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Nav dropdowns (算法演示 / 小游戏)
  var dropdowns = Array.prototype.slice.call(document.querySelectorAll('.nav-dropdown'));
  // 仅在支持 hover 的指针设备上启用悬浮展开，避免触屏「点一下先展开又立即收起」
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function closeDropdown (dropdown) {
    dropdown.classList.remove('open');
    var dropdownToggle = dropdown.querySelector('.nav-dropdown-toggle');
    if (dropdownToggle) dropdownToggle.setAttribute('aria-expanded', 'false');
  }

  function closeAllDropdowns (except) {
    dropdowns.forEach(function (dropdown) {
      if (dropdown !== except) closeDropdown(dropdown);
    });
  }

  dropdowns.forEach(function (dropdown) {
    var dropdownToggle = dropdown.querySelector('.nav-dropdown-toggle');
    if (!dropdownToggle) return;

    dropdownToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = dropdown.classList.toggle('open');
      dropdownToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) closeAllDropdowns(dropdown);
    });
    // hover 展开（桌面端）
    if (canHover) {
      dropdown.addEventListener('mouseenter', function () {
        closeAllDropdowns(dropdown);
        dropdown.classList.add('open');
        dropdownToggle.setAttribute('aria-expanded', 'true');
      });
      dropdown.addEventListener('mouseleave', function () {
        closeDropdown(dropdown);
      });
    }
    // 点击菜单项后收起
    dropdown.querySelectorAll('.nav-dropdown-item').forEach(function (item) {
      item.addEventListener('click', function () {
        closeDropdown(dropdown);
      });
    });
  });

  if (dropdowns.length) {
    // 点击页面其他位置收起
    document.addEventListener('click', function () {
      closeAllDropdowns();
    });
    // Esc 收起
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAllDropdowns();
    });
  }

  // Mobile nav toggle
  var toggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      nav.classList.toggle('open');
    });
    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
      });
    });
  }

  // Hero typing effect: the whole window-body document (heading, paragraph,
  // list, code block) is typed character by character like someone writing
  // in the editor. After a hold it is wiped (no backspace) and retyped —
  // always forward, endlessly looping.
  var stage = document.getElementById('hero-window-body');
  if (stage) {
    // Typing script: each block = { tag, parent?, code?, segments }
    // segment = { text, tag? (strong/em), cls? (code token color) }
    //
    // 文档内容与右侧 AI 助手面板的对话呼应：
    // 这是一篇「AI 检查过」的会议纪要——AI 改写了啰嗦的口语，
    // 补全了清单，访客看到的是「AI 参与写作之后」的文档形态。
    var script = [
      { tag: 'h2', segments: [{ text: '# 产品周会纪要' }] },
      { tag: 'p', segments: [
        { text: 'AI 助手已把口语记录整理成' },
        { text: '要点', tag: 'strong' },
        { text: '，并修正了两处' },
        { text: '错别字', tag: 'em' },
        { text: '。' }
      ] },
      { tag: 'li', parent: 'ul', segments: [{ text: '编辑器：全平台构建通过' }] },
      { tag: 'li', parent: 'ul', segments: [{ text: '插件市场：新增 2 个插件' }] },
      { tag: 'li', parent: 'ul', segments: [{ text: '下周：发布 0.1.1 版本' }] },
      { tag: 'pre', code: true, segments: [
        { text: '// AI 生成', cls: 'tok-comment' },
        { text: '\nconst ', cls: 'tok-keyword' },
        { text: 'tasks', cls: '' },
        { text: ' = [', cls: '' },
        { text: '"发布 0.1.1"', cls: 'tok-string' },
        { text: ', ', cls: '' },
        { text: '"更新官网"', cls: 'tok-string' },
        { text: '];', cls: '' }
      ] }
    ];

  // AI 面板打开时暂停打字机：访客的注意力一次只给一个动画
  var heroTypingPaused = false;
  var typingDelayScale = function (d) { return heroTypingPaused ? Math.max(d, 250) : d };

  var TYPE_START_DELAY = 600;    // delay before first character
  var CJK_CHAR_DELAY = 95;       // CJK chars base delay (+ jitter)
  var ASCII_CHAR_DELAY = 55;     // ascii chars base delay (+ jitter)
  var SPACE_DELAY = 30;          // fast through spaces
  var NEWLINE_DELAY = 380;       // pause at line breaks
  var BLOCK_PAUSE = 450;         // pause between blocks
  var HOLD_AFTER_TYPED = 5000;   // 打完整篇后停留多久，然后清屏重打
  var HOLD_AFTER_DELETED = 800;  // 清屏后到重新开始打字的间隔

  stage.textContent = '';
  var cursor = document.createElement('span');
  cursor.className = 'typing-cursor';
  stage.appendChild(cursor);

  var typedSpans = [];   // every created segment element, in order
  var parents = {};      // shared parent elements, e.g. the <ul>
  var blockIndex = 0;
  var segIndex = 0;
  var charIndex = 0;
  var blockEl = null;    // element receiving the current block
  var segEl = null;      // element receiving the current segment

      function startBlock() {
        var block = script[blockIndex];
        var host = stage;
        if (block.parent) {
          if (!parents[block.parent]) {
            parents[block.parent] = document.createElement(block.parent);
            stage.appendChild(parents[block.parent]);
          }
          host = parents[block.parent];
        }
        blockEl = document.createElement(block.tag);
        host.appendChild(blockEl);
        if (block.code) {
          var codeEl = document.createElement('code');
          blockEl.appendChild(codeEl);
          blockEl = codeEl; // segments go inside <code>
        }
        blockEl.appendChild(cursor);
      }

      function typeStep() {
        var block = script[blockIndex];
        if (!blockEl) startBlock();
        var seg = block.segments[segIndex];
        if (charIndex === 0) {
          segEl = seg.tag ? document.createElement(seg.tag) : document.createElement('span');
          if (seg.cls) segEl.className = seg.cls;
          blockEl.insertBefore(segEl, cursor);
          typedSpans.push(segEl);
        }
        var ch = seg.text.charAt(charIndex);
        segEl.textContent += ch;
        charIndex++;

        if (charIndex >= seg.text.length) {
          segIndex++;
          charIndex = 0;
          segEl = null;
          if (segIndex >= block.segments.length) {
            blockIndex++;
            segIndex = 0;
            blockEl = null;
            if (blockIndex >= script.length) {
              // fully typed → hold, then wipe and retype from the top
              setTimeout(restartAfterHold, typingDelayScale(HOLD_AFTER_TYPED));
              return;
            }
            setTimeout(typeStep, typingDelayScale(BLOCK_PAUSE));
            return;
          }
        }

        var delay;
        if (ch === '\n') {
          delay = NEWLINE_DELAY;
        } else if (ch === ' ') {
          delay = SPACE_DELAY;
        } else if (ch.charCodeAt(0) > 0x2e80) {
          delay = CJK_CHAR_DELAY + Math.random() * 60;
        } else {
          delay = ASCII_CHAR_DELAY + Math.random() * 50;
        }
        setTimeout(typeStep, typingDelayScale(delay));
      }

      // 打完整篇后：停留 → 清屏 → 从头正向重打（不做退格删除，避免“倒放”观感）
      function restartAfterHold() {
        Array.prototype.slice.call(stage.childNodes).forEach(function (node) {
          if (node !== cursor) stage.removeChild(node);
        });
        typedSpans = [];
        parents = {};
        blockIndex = 0;
        segIndex = 0;
        charIndex = 0;
        blockEl = null;
        segEl = null;
        setTimeout(typeStep, typingDelayScale(HOLD_AFTER_DELETED));
      }

  setTimeout(typeStep, TYPE_START_DELAY);
  }

  // ===== Hero AI 助手面板：自动轮播 + 点击手动切换 =====
  var aiPanel = document.getElementById('hero-ai-panel');
  var aiToggle = document.getElementById('ai-panel-toggle');
  var aiLog = document.getElementById('hero-ai-log');
  var aiInputText = document.getElementById('hero-ai-input-text');
  if (aiPanel && aiToggle && aiLog) {
    var REOPEN_DELAY = 12000;      // 用户手动收起后，隔多久自动重新打开
    var aiTimer = null;
    var aiOpen = false;

    // 演示对话：与左侧文档呼应——AI 整理了这份会议纪要
    var AI_SCRIPT = [
      { who: 'user', text: '把今天的口语记录整理成纪要' },
      { who: 'bot',  text: '已整理：3 个要点，修正 2 处错别字，清单格式如下…' },
      { who: 'user', text: '很好，插入到文档' },
      { who: 'bot',  text: '✓ 已插入到 产品周会纪要.md' }
    ];

    function openAI() {
      if (aiOpen) return;
      aiOpen = true;
      heroTypingPaused = true;              // 暂停正文打字机，注意力让给 AI 对话
      aiToggle.classList.add('is-on');
      aiToggle.setAttribute('aria-expanded', 'true');
      aiPanel.closest('.app-shot__window').classList.add('app-shot__ai-open');
      clearTimeout(aiTimer);
      // 面板展开动画(0.3s)后开始对话
      aiTimer = setTimeout(playChat, 450);
    }

    function closeAI() {
      if (!aiOpen) return;
      aiOpen = false;
      heroTypingPaused = false;             // 恢复正文打字机
      aiToggle.classList.remove('is-on');
      aiToggle.setAttribute('aria-expanded', 'false');
      aiPanel.closest('.app-shot__window').classList.remove('app-shot__ai-open');
      clearTimeout(aiTimer);
      if (aiInputText) aiInputText.textContent = '输入消息，或点击右侧 🤖 收起';
      // 收起后清空对话，下次演示从头开始；稍后清，配合收起动画
      setTimeout(function () {
        if (!aiOpen && aiLog) aiLog.innerHTML = '';
      }, 400);
      // 面板打开后不再自动收回；只有用户主动收起时，隔一段时间自动重新打开
      aiTimer = setTimeout(openAI, REOPEN_DELAY);
    }

    function playChat() {
      aiLog.innerHTML = '';
      var i = 0;
      function nextMsg() {
        if (!aiOpen) return;   // 中途收起则停止
        if (i >= AI_SCRIPT.length) {
          // 演示完毕：面板保持打开，对话留屏
          return;
        }
        var m = AI_SCRIPT[i++];
        var el = document.createElement('div');
        el.className = 'app-shot__ai-msg app-shot__ai-msg--' + (m.who === 'user' ? 'user' : 'bot');
        aiLog.appendChild(el);
        // 逐字打出
        var c = 0;
        (function typeChar() {
          if (!aiOpen) return;
          if (c < m.text.length) {
            el.textContent += m.text.charAt(c++);
            setTimeout(typeChar, m.who === 'user' ? 45 : 30);
          } else {
            setTimeout(nextMsg, m.who === 'user' ? 500 : 900);
          }
        })();
      }
      nextMsg();
    }

    // 点击 🤖：手动开/关（唯一关闭方式；自动逻辑不会关面板）
    aiToggle.addEventListener('click', function () {
      if (aiOpen) { closeAI() } else { openAI() }
    });

    // 进场即展开：页面加载 800ms 后打开 AI 面板，演示「AI 整理纪要」的完整流程
    aiTimer = setTimeout(openAI, 800);
  }
})();
