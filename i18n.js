/*
 * Dragonle – languages (English / Deutsch).
 * The game is written in English. In German, every piece of text that reaches the screen is translated
 * by phrase: longest phrases first, whole words only. The German phrase book lives in lang-de.js.
 */
(function (root) {
  'use strict';
  const KEY = 'dragonle-lang';
  let lang = 'en';
  try { lang = localStorage.getItem(KEY) || ((navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en'); } catch (e) { lang = 'en'; }
  if (lang !== 'de') lang = 'en';
  const D = Object.create(null);
  let re = null;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function build() {
    const keys = Object.keys(D).sort((a, b) => b.length - a.length).map(esc);
    re = keys.length ? new RegExp('(?<![A-Za-zÀ-ÿ])(?:' + keys.join('|') + ')(?![A-Za-zÀ-ÿ])', 'g') : null;
  }
  // phrases with placeholders such as "{f} has bled for this sky" become patterns that capture the names
  const P = [];
  function addPattern(en, de) {
    const names = [];
    const src = esc(en).replace(/\\\{(\w+)\\\}/g, (m, k) => { names.push(k); return '(.+?)'; });
    P.push({ re: new RegExp('(?<![A-Za-zÀ-ÿ])' + src + '(?![A-Za-zÀ-ÿ])', 'g'), names, de });
  }
  // translate plain text
  function t(s) {
    if (lang !== 'de' || s == null || !re) return s;
    s = String(s);
    const kept = [];
    for (const p of P) {
      if (!p.re.test(s)) { p.re.lastIndex = 0; continue; }
      p.re.lastIndex = 0;
      s = s.replace(p.re, (...m) => {
        let out = p.de;
        p.names.forEach((k, i) => { out = out.split('{' + k + '}').join(m[i + 1].replace(re, w => D[w])); });
        kept.push(out); return '\u0001' + (kept.length - 1) + '\u0002';
      });
    }
    s = s.replace(re, m => D[m]);
    return kept.length ? s.replace(/\u0001(\d+)\u0002/g, (m, i) => kept[+i]) : s;
  }
  // translate an HTML string: text between tags and a few readable attributes
  function html(h) {
    if (lang !== 'de' || h == null || !re) return h;
    return String(h).replace(/(<[^>]*>)|([^<]+)/g, (m, tag, text) => tag
      ? tag.replace(/\b(title|alt|aria-label|placeholder)="([^"]*)"/g, (mm, a, v) => a + '="' + t(v) + '"')
      : t(text));
  }
  // translate text nodes and attributes already in the page (dialogs built step by step)
  function dom(node) {
    if (lang !== 'de' || !node || !re) return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => { const v = t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; });
    node.querySelectorAll && node.querySelectorAll('[title],[alt],[aria-label],[placeholder]').forEach(el => {
      ['title', 'alt', 'aria-label', 'placeholder'].forEach(a => { const v = el.getAttribute(a); if (v) { const x = t(v); if (x !== v) el.setAttribute(a, x); } });
    });
  }
  function add(obj) {
    for (const k in obj) {
      if (!obj[k]) continue;
      const v = String(obj[k]).replace(/ß/g, 'ss');
      if (/\{\w+\}/.test(k)) addPattern(k, v); else D[k] = v;
    }
    P.sort((a, b) => b.re.source.length - a.re.source.length);
    build();
  }
  function set(l) { try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ } location.reload(); }
  root.I18N = { get lang() { return lang; }, t, html, dom, add, set, locale: () => (lang === 'de' ? 'de-CH' : 'en-US') };
})(typeof window !== 'undefined' ? window : globalThis);
