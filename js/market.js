// 插件市场列表页：分类过滤（纯客户端）
(function () {
  'use strict';

  var filter = document.getElementById('market-filter');
  var grid = document.getElementById('market-grid');
  if (!filter || !grid) return;

  var chips = Array.prototype.slice.call(filter.querySelectorAll('.market-chip'));
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.market-card'));

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var cat = chip.getAttribute('data-cat');
      chips.forEach(function (c) {
        var active = c === chip;
        c.classList.toggle('active', active);
        c.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      cards.forEach(function (card) {
        var show = cat === 'all' || card.getAttribute('data-cat') === cat;
        card.style.display = show ? '' : 'none';
      });
    });
  });
})();
