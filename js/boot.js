/* Выполняется до отрисовки страницы: решает, с какого перехода она начнётся. */
(function () {
  var root = document.documentElement;
  try {
    var t = JSON.parse(sessionStorage.getItem('pt') || 'null');
    if (t && t.type === 'fade') root.classList.add('entering');
    else if (t && t.type === 'expand') root.classList.add('from-expand');
    else if (!sessionStorage.getItem('seen')) root.classList.add('first-visit');
  } catch (e) { /* хранилище недоступно: просто показываем страницу */ }
})();
