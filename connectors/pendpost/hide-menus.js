// Hides pendpost Studio menus that Marketing OS owners never use, so posts
// are only approved in the dashboard (brand check, pause switch and
// logs/actions.log apply there). pendpost's own build is never edited:
// theme.js copies this file next to it and loads it from index.html.
// pendpost's menu buttons have no ids, so they are matched by their label.
(function () {
  var HIDE = ['Approvals', 'Library', 'Radar', '24/7 cloud service', 'New post'];

  function label(el) {
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function hide() {
    var aside = document.querySelector('aside');
    if (!aside) return;
    aside.querySelectorAll('button, a').forEach(function (el) {
      var text = label(el);
      // Menu items may carry a count after the name (e.g. "Approvals 1").
      var hit = HIDE.some(function (name) {
        return text.indexOf(name) === 0 && /^\s*\d*$/.test(text.slice(name.length));
      });
      if (!hit) return;
      // "New post" sits in a split button with a menu arrow: hide both.
      var target = text === 'New post' && el.parentElement && el.parentElement.querySelectorAll('button').length === 2 ? el.parentElement : el;
      if (target.style.display !== 'none') target.style.display = 'none';
    });
  }

  function start() {
    hide();
    new MutationObserver(hide).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
