/* RiderBank multilingual layer — EN / NL / DE / ES / 中文 (ZH)
   Dictionary-driven DOM translation, same UX as zebike.space:
   dropdown with native + English labels; EN source needs no dictionary.
   Keeps legacy .en/.zh span pairs working and dispatches 'langchange'. */
(function () {
  'use strict';

  var KEY = 'riderbank_language_v1';
  var LANGS = [
    { code: 'en', native: 'English', english: 'English' },
    { code: 'nl', native: 'Nederlands', english: 'Dutch' },
    { code: 'de', native: 'Deutsch', english: 'German' },
    { code: 'es', native: 'Español', english: 'Spanish' },
    { code: 'zh', native: '简体中文', english: 'Mandarin' }
  ];
  var DICT = {}, loaded = {};
  var current = localStorage.getItem(KEY) || 'en';
  if (!LANGS.some(function (l) { return l.code === current; })) current = 'en';

  function dictUrl(code) {
    return 'assets/js/i18n_' + code + '.json';
  }
  function loadDict(code) {
    if (code === 'en' || loaded[code]) return Promise.resolve();
    loaded[code] = fetch(dictUrl(code))
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) { DICT[code] = d; })
      .catch(function () { DICT[code] = {}; });
    return loaded[code];
  }
  function lookup(source) {
    if (!source || current === 'en') return source;
    if (current === 'zh') return source; // ZH handled by .zh spans
    var t = DICT[current] || {};
    var key = String(source).replace(/\s+/g, ' ').trim();
    return Object.prototype.hasOwnProperty.call(t, key) ? t[key] : source;
  }
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, SVG: 1 };

  function apply(root) {
    var scope = root || document;
    // 1. legacy .en/.zh spans — CSS handles visibility via [data-lang]
    // 2. dictionary text nodes (skip nodes inside .zh)
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !/\S/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        var p = node.parentElement;
        if (!p || SKIP[p.tagName]) return NodeFilter.FILTER_REJECT;
        if (p.closest('.zh, .lang-menu, [data-i18n-ignore]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      if (!n.__src) n.__src = n.nodeValue;
      var out = lookup(n.__src);
      if (n.nodeValue !== out) n.nodeValue = out;
    });
    // 3. attributes
    var elements = [];
    if (scope.querySelectorAll) elements = Array.prototype.slice.call(scope.querySelectorAll('*'));
    elements.forEach(function (el) {
      if (SKIP[el.tagName] || el.closest('.lang-menu, [data-i18n-ignore]')) return;
      if (!el.__attrs) el.__attrs = {};
      ATTRS.forEach(function (a) {
        if (!el.hasAttribute(a)) return;
        var src = el.__attrs[a] || el.getAttribute(a);
        el.__attrs[a] = src;
        var out = lookup(src);
        if (el.getAttribute(a) !== out) el.setAttribute(a, out);
      });
    });
    document.documentElement.setAttribute('data-lang', current);
    document.documentElement.setAttribute('lang', current === 'zh' ? 'zh-Hans' : current);
  }

  // ---------- dropdown UI ----------
  function buildSwitch() {
    var old = document.querySelector('.lang-btn');
    if (!old) return;
    var box = document.createElement('div');
    box.className = 'lang-switch';
    box.innerHTML =
      '<button class="lang-btn" type="button" aria-haspopup="true" aria-expanded="false" data-i18n-ignore>' +
      '<span class="lang-globe">🌐</span><span id="langCurrentLabel">English</span><span class="caret">▼</span></button>' +
      '<div class="lang-menu" role="menu"></div>';
    old.parentNode.replaceChild(box, old);
    var menu = box.querySelector('.lang-menu');
    menu.innerHTML = LANGS.map(function (l) {
      return '<button type="button" class="lang-option' + (l.code === current ? ' active' : '') + '" data-code="' + l.code + '" role="menuitem" data-i18n-ignore>' +
        '<span class="lang-native">' + l.native + '</span><span class="lang-english">' + l.english + '</span></button>';
    }).join('');
    var btn = box.querySelector('.lang-btn');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) {
      var opt = e.target.closest('.lang-option');
      if (opt) { setLang(opt.getAttribute('data-code')); menu.classList.remove('open'); btn.setAttribute('aria-expanded','false'); }
    });
    document.addEventListener('click', function () { menu.classList.remove('open'); btn.setAttribute('aria-expanded','false'); });
    updateLabel();
  }
  function updateLabel() {
    var label = document.getElementById('langCurrentLabel');
    if (!label) return;
    var l = LANGS.find(function (x) { return x.code === current; });
    label.textContent = l ? l.native : 'English';
  }
  function setLang(code) {
    if (!LANGS.some(function (l) { return l.code === code; })) return;
    current = code;
    localStorage.setItem(KEY, code);
    loadDict(code).then(function () {
      apply(document);
      updateLabel();
      document.querySelectorAll('.lang-option').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-code') === code);
      });
      document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: code } }));
      // pages re-render calculator output on langchange — translate after them
      setTimeout(function () { apply(document); }, 0);
    });
  }

  window.RB_LANG = setLang;
  window.RB_LANGS = LANGS;
  window.RB_CURRENT_LANG = function () { return current; };
  window.RB_I18N_APPLY = apply;
  // legacy API used by older pages
  window.ZEBIKE_LANG = function () { setLang(current === 'en' ? 'zh' : 'en'); };

  document.addEventListener('DOMContentLoaded', function () {
    buildSwitch();
    loadDict(current).then(function () {
      apply(document);
      setTimeout(function () { apply(document); }, 120); // catch calculator-rendered content
    });
  });
})();
