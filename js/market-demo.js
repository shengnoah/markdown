// 插件市场 FBASIC 详情页：示例程序一键载入并运行
(function () {
  'use strict';

  var tabs = Array.prototype.slice.call(document.querySelectorAll('.market-demo-tab'));
  if (!tabs.length) return;

  var input = document.getElementById('fbasic-console-input');

  // 三段示例：载入后逐条输入，模拟真实录入过程
  var DEMOS = {
    hello: [
      '10 PRINT "HELLO, XIENBAO!"',
      '20 PRINT "THIS IS FAMILY BASIC"',
      '30 END',
      'RUN'
    ],
    loop: [
      '10 FOR I = 1 TO 5',
      '20 PRINT I; " * "; I; " = "; I * I',
      '30 NEXT I',
      '40 END',
      'RUN'
    ],
    pattern: [
      '10 FOR I = 1 TO 8',
      '20 PRINT STRING$(I, "*")',
      '30 NEXT I',
      '40 END',
      'RUN'
    ]
  };

  // 输入框的执行逻辑由 fbasic-console.js 监听 Enter 实现，
  // 这里用 dispatchEvent 触发同样的回车事件，保证和手动输入完全一致。
  function typeLine(line) {
    return new Promise(function (resolve) {
      input.value = line;
      input.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', which: 13, keyCode: 13, bubbles: true
      }));
      setTimeout(resolve, 120);
    });
  }

  var busy = false;

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      if (busy) return;
      var demo = DEMOS[tab.getAttribute('data-demo')];
      if (!demo) return;

      busy = true;
      tabs.forEach(function (t) { t.classList.toggle('loaded', t === tab) });

      // 从干净状态开始：先 SYSTEM 重置
      var seq = ['SYSTEM'].concat(demo);
      var p = Promise.resolve();
      seq.forEach(function (line) {
        p = p.then(function () { return typeLine(line) });
      });
      p.then(function () { busy = false; input.focus() });
    });
  });
})();
