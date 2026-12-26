(function () {
  var d = document.documentElement;
  d.classList.add('js');
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var theme = get('theme') === 'light' ? 'light' : 'dark';
  d.dataset.theme = theme;
  if (get('motion') === 'paused') d.classList.add('motion-paused');

  // Desk intro (DeskScene.astro): home page only, never for reduced motion.
  if (location.pathname === '/' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    d.classList.add('desk');
    // A refresh starts at the desk instead of where the last visit left off (unless a #section was asked for).
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!location.hash) scrollTo(0, 0);
  }

  // Morph a project card into its case study (and back). Names are set only for the
  // one project involved, so no two elements on a page ever share a name.
  var slugOf = function (u) {
    if (!u) return null;
    var m = /^\/work\/([^/]+)\/?$/.exec(new URL(u, location.href).pathname);
    return m ? m[1] : null;
  };
  var tag = function (slug) {
    if (!slug) return [];
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-vt-slug="' + CSS.escape(slug) + '"]'));
    els.forEach(function (el) { el.style.viewTransitionName = 'vt-' + el.dataset.vtPart; });
    return els;
  };
  var untag = function (els) { els.forEach(function (el) { el.style.viewTransitionName = ''; }); };
  var cleanup = function (vt, els) { vt.finished.then(function () { untag(els); }, function () { untag(els); }); };
  addEventListener('pageswap', function (e) {
    if (!e.viewTransition || !e.activation) return;
    cleanup(e.viewTransition, tag(slugOf(e.activation.entry.url) || slugOf(location.href)));
  });
  addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    d.classList.add('vt-arrive');
    var act = window.navigation && navigation.activation;
    var from = act && act.from ? act.from.url : document.referrer;
    cleanup(e.viewTransition, tag(slugOf(location.href) || slugOf(from)));
  });
})();
