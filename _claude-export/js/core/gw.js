/*
 * gw.js — a ~250-line stand-in for Vue, used only by this prototype.
 *
 * Concepts map 1:1 to Vue 3 (see IMPLEMENTATION.md):
 *   GW.component(name, { state, actions, render })  ->  <script setup> + reactive() + template
 *   html`...`                                        ->  the <template> block
 *   data-on-click="Comp.action"                      ->  @click="action"
 *   GW.refresh() / inst.set()                        ->  Vue reactivity (automatic in Vue)
 *   GW.router                                         ->  vue-router
 *   GW.toast()                                        ->  a Pinia notifications store + <GwToast>
 *
 * Rendering is a full re-render of #app into a <template>, then a small DOM
 * "morph" that patches only what changed, so focus, caret and contentEditable
 * edits survive. Elements marked data-keep="<key>" are never patched while the
 * key stays the same (used for rich-text regions the user is typing into).
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- templates
  function Raw(s) { this.s = s; }
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ESC[c]); }
  function toStr(v) {
    if (v === null || v === undefined || v === false || v === true) return '';
    if (v instanceof Raw) return v.s;
    if (Array.isArray(v)) return v.map(toStr).join('');
    return esc(v);
  }
  function html(strings, ...vals) {
    let out = '';
    for (let i = 0; i < strings.length; i++) {
      out += strings[i];
      if (i < vals.length) out += toStr(vals[i]);
    }
    return new Raw(out);
  }
  const raw = (s) => new Raw(s || '');
  /** Boolean attribute helper: ${attr('disabled', !valid)} */
  const attr = (name, on) => (on ? raw(' ' + name) : raw(''));
  /** <option> list helper. items: strings or {value,label,disabled} */
  function options(items, current) {
    return raw(items.map((o) => {
      const v = typeof o === 'string' ? o : o.value;
      const l = typeof o === 'string' ? o : o.label;
      return '<option value="' + esc(v) + '"' + (String(v) === String(current) ? ' selected' : '') + (o && o.disabled ? ' disabled' : '') + '>' + esc(l) + '</option>';
    }).join(''));
  }

  // ---------------------------------------------------------------- morph
  function syncAttrs(from, to) {
    const ta = to.attributes;
    for (let i = from.attributes.length - 1; i >= 0; i--) {
      const n = from.attributes[i].name;
      if (!to.hasAttribute(n)) from.removeAttribute(n);
    }
    for (let i = 0; i < ta.length; i++) {
      if (from.getAttribute(ta[i].name) !== ta[i].value) from.setAttribute(ta[i].name, ta[i].value);
    }
  }
  function syncFormState(from, to) {
    const tag = from.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (from.type === 'checkbox' || from.type === 'radio') {
        from.checked = to.hasAttribute('checked');
      } else if (from.type !== 'file') {
        const v = tag === 'TEXTAREA' ? to.textContent : (to.getAttribute('value') || '');
        if (from.value !== v) from.value = v;
      }
    } else if (tag === 'OPTION') {
      from.selected = to.hasAttribute('selected');
    }
  }
  function sameNode(a, b) {
    if (a.nodeType !== b.nodeType) return false;
    if (a.nodeType !== 1) return true;
    if (a.tagName !== b.tagName) return false;
    const ka = a.getAttribute('data-key'); const kb = b.getAttribute('data-key');
    return ka === kb;
  }
  function morphChildren(from, to) {
    const fc = Array.from(from.childNodes);
    const tc = Array.from(to.childNodes);
    for (let i = 0; i < tc.length; i++) {
      const t = tc[i];
      const f = fc[i];
      if (!f) { from.appendChild(t.cloneNode(true)); continue; }
      if (!sameNode(f, t)) { from.replaceChild(t.cloneNode(true), f); continue; }
      morphNode(f, t);
    }
    for (let i = fc.length - 1; i >= tc.length; i--) from.removeChild(fc[i]);
  }
  function morphNode(from, to) {
    if (from.nodeType === 3 || from.nodeType === 8) {
      if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
      return;
    }
    const keep = to.getAttribute('data-keep');
    if (keep && from.getAttribute('data-keep') === keep) {
      // Rich-text region the user may be editing: only refresh non-content attributes.
      ['class', 'style', 'contenteditable', 'aria-readonly', 'data-ph'].forEach((n) => {
        const v = to.getAttribute(n);
        if (v === null) from.removeAttribute(n); else if (from.getAttribute(n) !== v) from.setAttribute(n, v);
      });
      return;
    }
    syncAttrs(from, to);
    if (from.tagName === 'TEXTAREA') { syncFormState(from, to); return; }
    morphChildren(from, to);
    syncFormState(from, to);
    if (from.tagName === 'SELECT') {
      const sel = to.querySelector('option[selected]') || to.querySelector('option');
      const v = sel ? sel.value : '';
      if (from.value !== v) from.value = v;
    }
  }

  // ---------------------------------------------------------------- components
  const registry = {};
  function component(name, def) {
    const inst = {
      name: name,
      def: def,
      s: def.state ? def.state() : {},
      timers: {},
      set(patch) {
        const p = typeof patch === 'function' ? patch(this.s) : patch;
        Object.assign(this.s, p);
        refresh();
      },
      /** Managed timeout: a second call with the same key cancels the first. */
      after(key, ms, fn) {
        clearTimeout(this.timers[key]);
        this.timers[key] = setTimeout(fn, ms);
      },
      every(key, ms, fn) {
        clearInterval(this.timers[key]);
        this.timers[key] = setInterval(fn, ms);
      },
      stop(key) { clearTimeout(this.timers[key]); clearInterval(this.timers[key]); },
      reset(extra) {
        Object.keys(this.timers).forEach((k) => this.stop(k));
        this.s = def.state ? def.state(extra || {}) : {};
      }
    };
    inst.actions = {};
    Object.keys(def.actions || {}).forEach((k) => { inst.actions[k] = def.actions[k].bind(inst); });
    registry[name] = inst;
    return inst;
  }
  const get = (name) => registry[name];
  function view(name, props) {
    const inst = registry[name];
    if (!inst) return html`<div class="gw-missing">Missing component ${name}</div>`;
    return inst.def.render.call(inst, inst.s, props || {});
  }
  /** Shorthand for an event binding attribute: ${on('click', 'Upload.pick', id)} */
  function on(type, action, arg) {
    let s = ' data-on-' + type + '="' + esc(action) + '"';
    if (arg !== undefined && arg !== null) s += ' data-arg="' + esc(typeof arg === 'string' ? arg : JSON.stringify(arg)) + '"';
    return raw(s);
  }

  // ---------------------------------------------------------------- events
  const EVENTS = ['click', 'dblclick', 'input', 'change', 'keydown', 'keyup', 'mousedown', 'mouseup', 'focusin', 'focusout', 'dragstart', 'dragover', 'drop', 'dragend', 'dragleave', 'submit'];
  function dispatch(e) {
    const key = 'on' + e.type.charAt(0).toUpperCase() + e.type.slice(1);
    let el = e.target;
    while (el && el !== document) {
      if (el.dataset && el.dataset[key]) {
        const [comp, act] = el.dataset[key].split('.');
        const inst = registry[comp];
        const fn = inst && inst.actions[act];
        if (fn) {
          let arg = el.dataset.arg;
          if (arg && /^[[{]/.test(arg)) { try { arg = JSON.parse(arg); } catch (x) { /* keep string */ } }
          fn(e, el, arg);
        } else {
          console.warn('[gw] no action', el.dataset[key]);
        }
        return;
      }
      el = el.parentNode;
    }
  }
  EVENTS.forEach((t) => document.addEventListener(t, dispatch, t === 'focusin' || t === 'focusout' ? true : false));

  // ---------------------------------------------------------------- router
  const routes = [];
  let current = { view: null, params: [], query: {}, hash: '' };
  function route(re, viewName, onEnter) { routes.push({ re: re, view: viewName, onEnter: onEnter }); }
  function parseQuery(q) {
    const o = {};
    (q || '').split('&').filter(Boolean).forEach((p) => { const [k, v] = p.split('='); o[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    return o;
  }
  function resolve() {
    const hash = location.hash || '#/drafts';
    const [path, qs] = hash.split('?');
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) {
        const changed = current.hash !== hash;
        current = { view: r.view, params: m.slice(1), query: parseQuery(qs), hash: hash, path: path };
        window.scrollTo(0, 0);
        if (changed && r.onEnter) r.onEnter(current);
        refresh(true);
        return;
      }
    }
    location.hash = '#/drafts';
  }
  window.addEventListener('hashchange', resolve);
  const go = (hash) => { if (location.hash === hash) resolve(); else location.hash = hash; };

  // ---------------------------------------------------------------- render loop
  let root = null; let appRender = null; let queued = false;
  function refresh(now) {
    if (!root) return;
    if (now) { queued = false; paint(); return; }
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { if (queued) { queued = false; paint(); } });
  }
  function paint() {
    const t = document.createElement('template');
    t.innerHTML = toStr(appRender(current));
    morphChildren(root, t.content);
    document.dispatchEvent(new CustomEvent('gw:painted'));
  }
  function mount(el, renderFn) { root = el; appRender = renderFn; resolve(); }

  // ---------------------------------------------------------------- rich-text memory
  /** Remembers the HTML of contentEditable regions across re-renders (Vue: v-model on an editor). */
  const docs = {};
  document.addEventListener('input', (e) => {
    const el = e.target.closest && e.target.closest('[data-keep]');
    if (el && el.isContentEditable) docs[el.getAttribute('data-keep')] = el.innerHTML;
  }, true);
  const keep = (key, fallbackHtml) => raw(docs[key] !== undefined ? docs[key] : toStr(fallbackHtml));

  const tf = (v) => (v ? 'true' : 'false');
  window.GW = { tf, html, raw, esc, attr, options, component, get, view, on, route, go, mount, refresh, keep, docs,
    get current() { return current; } };
})();
