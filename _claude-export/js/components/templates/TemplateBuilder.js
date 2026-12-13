/*
 * TemplateBuilder — template details + two panes: Section Outline (left) and Section Library / Section Config (right).
 * Vue: views/grant-writer/TemplateBuilderView.vue
 *   ├─ TemplateDetailsCard.vue   (name, TA, disease, format with "Auto-updated" badges)
 *   ├─ SectionOutline.vue         (nested H1/H2/H3 tree, drag to reorder with children, ⋮ menu) — consider vuedraggable / SortableJS
 *   ├─ SectionLibraryBrowser.vue
 *   └─ SectionConfigPane.vue
 * Store: stores/templateBuilder.ts (sections[], activeId, browse, dirty) ; API: GET/PUT /api/grant-writer/templates/{id}
 */
(function () {
  const { html, icon, on, attr } = GW;
  const MAX = 50;
  const lv = (x) => x.level || 1;
  let seq = 100;
  const newSection = (extra) => Object.assign({ id: 'n' + (++seq), title: 'Untitled section', rule: 'ai', prompt: '', note: '', required: true, lockEdit: false, level: 1, filters: null, grantId: null }, extra || {});

  // ---- tree helpers (operate on the flat, ordered section list)
  const blockEnd = (secs, i) => { let j = i + 1; while (j < secs.length && lv(secs[j]) > lv(secs[i])) j++; return j; };
  const normalize = (arr) => { let prev = 0; return arr.map((x, k) => { let L = Math.max(1, Math.min(3, lv(x))); if (k === 0) L = 1; if (L > prev + 1) L = prev + 1; prev = L; return L === lv(x) ? x : Object.assign({}, x, { level: L }); }); };
  const prevSibling = (secs, i) => { let k = i - 1; while (k >= 0 && lv(secs[k]) > lv(secs[i])) k--; return (k >= 0 && lv(secs[k]) === lv(secs[i])) ? k : -1; };
  const nextSibling = (secs, i) => { const e = blockEnd(secs, i); return (e < secs.length && lv(secs[e]) === lv(secs[i])) ? e : -1; };
  function moveBlock(secs, from, to) {
    const end = blockEnd(secs, from);
    if (from < 0 || to < 0 || from === to || (to >= from && to < end)) return secs;
    const block = secs.slice(from, end); const rest = secs.slice(0, from).concat(secs.slice(end));
    const target = secs[to]; let at = rest.indexOf(target);
    if (to > from) { let j = at + 1; while (j < rest.length && lv(rest[j]) > lv(target)) j++; at = j; }
    return normalize(rest.slice(0, at).concat(block, rest.slice(at)));
  }
  const issueOf = (s) => (s.rule === 'ai' && !s.prompt.trim()) ? 'Needs prompt' : (s.rule === 'specific' && !s.grantId ? 'Needs source grant' : '');

  const tb = GW.component('TemplateBuilder', {
    state: () => ({ id: null, isNew: false, name: '', ta: '', disease: '', format: '', sections: [], activeId: null, browse: null, libQ: '', libLevel: 'All', libAll: false, ruleOpen: false, rowMenu: null, collapsed: {}, dragId: null, overId: null, dirty: false, savedOnce: false }),
    actions: {
      enter(e, el, a) {
        this.reset();
        if (a.id === 'new') { this.set({ id: 'new', isNew: true, ta: 'Infectious Disease', disease: 'HIV', format: 'Quality Improvement', browse: { mode: 'add' } }); return; }
        const t = GW.data.templates.find((x) => x.id === a.id) || GW.data.templates[0];
        const secs = JSON.parse(JSON.stringify(t.sections || (t.preset ? GW.data.templatePresets[t.preset] : GW.data.templatePresets['oncology-qi'])));
        const active = (a.query && a.query.section && secs.find((x) => x.id === a.query.section)) ? a.query.section : secs[0].id;
        // Big templates: collapse every H1 with children except the one holding the active section.
        const collapsed = {};
        if (secs.length > 20) {
          const ai = secs.findIndex((x) => x.id === active); let k = ai; while (k > 0 && lv(secs[k]) > 1) k--;
          secs.forEach((x, i) => { if (lv(x) === 1 && i !== k && secs[i + 1] && lv(secs[i + 1]) > 1) collapsed[x.id] = true; });
        }
        this.set({ id: t.id, name: t.name, ta: t.ta, disease: t.disease || '', format: t.format, sections: secs, activeId: active, collapsed: collapsed });
      },
      // details
      setName(e) { this.set({ name: e.target.value, dirty: true }); },
      setTa(e) { const v = e.target.value; const d = (GW.data.taxonomy.diseaseStates[v] || []).indexOf(this.s.disease) !== -1 ? this.s.disease : ''; this.set({ ta: v, disease: d, dirty: true }); },
      setDisease(e) { this.set({ disease: e.target.value, dirty: true }); },
      setFormat(e) { this.set({ format: e.target.value, dirty: true }); },
      save() {
        const s = this.s; const issues = s.sections.filter(issueOf).length;
        let t = GW.data.templates.find((x) => x.id === s.id);
        if (!t) { t = { id: 't' + Date.now(), updated: 'Today', by: 'L. Sanchez', fresh: true }; GW.data.templates.unshift(t); }
        Object.assign(t, { name: s.name, ta: s.ta, disease: s.disease, format: s.format, sections: JSON.parse(JSON.stringify(s.sections)), updated: 'Today' });
        const wasNew = s.isNew;
        this.set({ dirty: false, savedOnce: true, isNew: false, id: t.id });
        GW.toast(issues ? 'Template saved. ' + issues + (issues === 1 ? ' section still needs' : ' sections still need') + ' setup.' : 'Template saved.', { kind: issues ? 'warn' : 'ok' });
        if (wasNew) history.replaceState(null, '', '#/templates/' + t.id);
      },
      // outline
      select(e, el, id) { this.set({ activeId: id, browse: null, ruleOpen: false, rowMenu: null }); },
      toggleCollapse(e, el, id) { const c = Object.assign({}, this.s.collapsed); c[id] = !c[id]; this.set({ collapsed: c, rowMenu: null }); },
      toggleRowMenu(e, el, id) { this.set({ rowMenu: this.s.rowMenu === id ? null : id, ruleOpen: false }); },
      closeMenus() { this.set({ ruleOpen: false, rowMenu: null }); },
      addSection() { if (this.s.sections.length < MAX) this.set({ browse: { mode: 'add' }, libQ: '', libLevel: 'All', ruleOpen: false, rowMenu: null }); },
      addSub(e, el, id) { const c = Object.assign({}, this.s.collapsed); c[id] = false; this.set({ browse: { mode: 'sub', parent: id }, libQ: '', libLevel: 'All', rowMenu: null, collapsed: c }); },
      duplicate(e, el, id) {
        const secs = this.s.sections; const i = secs.findIndex((x) => x.id === id); if (i < 0 || secs.length >= MAX) return;
        const copy = newSection(Object.assign({}, secs[i], { title: secs[i].title + ' (copy)' })); copy.id = 'n' + (++seq);
        const be = blockEnd(secs, i);
        this.set({ sections: secs.slice(0, be).concat([copy], secs.slice(be)), activeId: copy.id, dirty: true, rowMenu: null, browse: null });
        GW.toast('Section duplicated.');
      },
      remove(e, el, id) {
        const secs = this.s.sections; const i = secs.findIndex((x) => x.id === id); if (i < 0) return;
        const be = blockEnd(secs, i); const kids = be - i - 1; const before = secs; const prevActive = this.s.activeId;
        const hit = secs.slice(i, be).some((y) => y.id === this.s.activeId);
        const nextActive = hit ? (secs[be] ? secs[be].id : (secs[i - 1] ? secs[i - 1].id : null)) : this.s.activeId;
        this.set({ sections: normalize(secs.slice(0, i).concat(secs.slice(be))), activeId: nextActive, dirty: true, rowMenu: null });
        GW.toast('Deleted “' + secs[i].title + '”' + (kids ? ' and ' + kids + (kids === 1 ? ' subsection' : ' subsections') : '') + '.', { kind: 'neutral', undo: () => this.set({ sections: before, activeId: prevActive }) });
      },
      moveUp(e, el, id) { const secs = this.s.sections; const i = secs.findIndex((x) => x.id === id); const k = prevSibling(secs, i); this.set({ rowMenu: null }); if (k >= 0) this.set({ sections: moveBlock(secs, i, k), dirty: true }); },
      moveDown(e, el, id) { const secs = this.s.sections; const i = secs.findIndex((x) => x.id === id); const k = nextSibling(secs, i); this.set({ rowMenu: null }); if (k >= 0) this.set({ sections: moveBlock(secs, i, k), dirty: true }); },
      dragStart(e, el, id) { try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); } catch (x) { /* ignore */ } this.set({ dragId: id }); },
      dragOver(e, el, id) { e.preventDefault(); if (this.s.overId !== id) this.set({ overId: id }); },
      drop(e, el, id) { e.preventDefault(); const secs = this.s.sections; const from = secs.findIndex((x) => x.id === this.s.dragId); const to = secs.findIndex((x) => x.id === id); this.set({ sections: moveBlock(secs, from, to), dirty: true, dragId: null, overId: null }); },
      dragEnd() { this.set({ dragId: null, overId: null }); },
      // library browser
      closeBrowse() { this.set({ browse: null, libQ: '' }); },
      libQuery(e) { this.set({ libQ: e.target.value }); },
      toggleLibAll() { this.set({ libAll: !this.s.libAll }); },
      libLevel(e, el, l) { this.set({ libLevel: l }); },
      openReplace() { this.set({ browse: { mode: 'replace' }, libQ: '', libLevel: 'All', ruleOpen: false }); },
      pickLib(e, el, title) {
        const s = this.s; const br = s.browse; const entry = GW.data.sectionLibrary.find((x) => x.title === title);
        if (br.mode === 'replace') { patch(this, { title: title }); this.set({ browse: null }); GW.toast('Section changed to “' + title + '”.'); return; }
        if (s.sections.length >= MAX) return;
        let arr; let ns;
        if (br.mode === 'sub') {
          const pi = s.sections.findIndex((x) => x.id === br.parent); const parent = s.sections[pi];
          ns = newSection({ title: title, rule: entry.rule, level: Math.min(3, lv(parent) + 1) });
          const at = blockEnd(s.sections, pi); arr = s.sections.slice(0, at).concat([ns], s.sections.slice(at));
        } else { ns = newSection({ title: title, rule: entry.rule, level: entry.level }); arr = s.sections.concat([ns]); }
        this.set({ sections: normalize(arr), activeId: ns.id, dirty: true, browse: null, libQ: '' });
        GW.toast('Added “' + title + '” from the section library.');
      },
      // config
      setLevel(e) {
        const s = this.s; const idx = s.sections.findIndex((x) => x.id === s.activeId); const L = parseInt(e.target.value, 10);
        const delta = L - lv(s.sections[idx]); const end = blockEnd(s.sections, idx);
        this.set({ sections: normalize(s.sections.map((x, k) => (k >= idx && k < end) ? Object.assign({}, x, { level: Math.max(1, Math.min(3, lv(x) + delta)) }) : x)), dirty: true });
      },
      toggleRule() { this.set({ ruleOpen: !this.s.ruleOpen }); },
      pickRule(e, el, k) { patch(this, { rule: k }); this.set({ ruleOpen: false }); },
      prompt(e) { patch(this, { prompt: e.target.value }); },
      insertVar(e, el, v) { const s = active(this); patch(this, { prompt: (s.prompt ? s.prompt.replace(/\s*$/, ' ') : '') + v }); },
      removeTag(e, el, a) { const F = filters(this); F[a.k] = F[a.k].filter((x) => x !== a.v); patch(this, { filters: F }); },
      addTag(e, el, k) { const v = e.target.value; if (!v) return; const F = filters(this); if (F[k].indexOf(v) === -1) F[k] = F[k].concat([v]); patch(this, { filters: F }); },
      pickGrant(e, el, id) { patch(this, { grantId: id }); },
      note(e) { patch(this, { note: e.target.value }); },
      toggleRequired() { patch(this, { required: !active(this).required }); },
      toggleLock() { patch(this, { lockEdit: !active(this).lockEdit }); },
      prev() { const s = this.s; const i = s.sections.findIndex((x) => x.id === s.activeId); if (i > 0) { revealSection(this, s.sections[i - 1].id); } },
      next() { const s = this.s; const i = s.sections.findIndex((x) => x.id === s.activeId); if (i < s.sections.length - 1) { revealSection(this, s.sections[i + 1].id); } }
    },
    render(s) {
      const secs = s.sections; const n = secs.length;
      const idx = secs.findIndex((x) => x.id === s.activeId);
      const sec = idx >= 0 ? secs[idx] : null;
      const issues = secs.filter(issueOf).length;
      const valid = s.name.trim() && s.ta && s.format && n > 0;
      const T = GW.data.taxonomy;
      const browse = s.browse || (n === 0 ? { mode: 'add' } : null);
      const saveText = s.dirty ? 'Unsaved changes' : (s.savedOnce ? 'All changes saved' : (s.isNew ? 'Not saved yet' : 'Last saved Oct 14, 2026'));

      // outline rows (respecting collapsed blocks)
      const visible = []; let cl = null;
      secs.forEach((x, i) => { const L = lv(x); if (cl !== null && L > cl) return; cl = null; visible.push(i); if (s.collapsed[x.id] && blockEnd(secs, i) > i + 1) cl = L; });
      const dragFrom = secs.findIndex((x) => x.id === s.dragId); const dragEnd = dragFrom >= 0 ? blockEnd(secs, dragFrom) : -1;
      const outline = visible.map((i, vi) => {
        const x = secs[i]; const L = lv(x); const kids = blockEnd(secs, i) - i - 1; const isCol = !!s.collapsed[x.id] && kids > 0;
        const isActive = x.id === s.activeId; const menuOpen = s.rowMenu === x.id; const issue = issueOf(x);
        const over = s.overId === x.id && s.dragId && s.dragId !== x.id;
        return html`<li class="ol-row lvl${L} ${isActive ? 'is-active' : ''} ${over ? (dragFrom < i ? 'drop-below' : 'drop-above') : ''}" style="${dragFrom >= 0 && i >= dragFrom && i < dragEnd ? 'opacity:.4' : ''}" data-key="${x.id}"
            draggable="true" ${on('dragstart', 'TemplateBuilder.dragStart', x.id)} ${on('dragover', 'TemplateBuilder.dragOver', x.id)} ${on('drop', 'TemplateBuilder.drop', x.id)} ${on('dragend', 'TemplateBuilder.dragEnd')}>
          <div class="ol-row__line" style="padding-left:${(L - 1) * 16}px">
            <span class="ol-row__grip" title="Drag to reorder">${icon('drag', 14)}</span>
            ${kids ? html`<button class="ol-row__caret" aria-expanded="${GW.tf(!isCol)}" aria-label="${isCol ? 'Expand' : 'Collapse'} ${x.title}" ${on('click', 'TemplateBuilder.toggleCollapse', x.id)}>${icon(isCol ? 'chevronRight' : 'chevronDown', 14)}</button>` : html`<span class="ol-row__caret-sp"></span>`}
            <button class="ol-row__main" aria-current="${GW.tf(isActive)}" title="${x.title} · ${GW.data.rules[x.rule].short}" ${on('click', 'TemplateBuilder.select', x.id)}>
              <span class="ol-row__title">${x.title}</span>
              ${isCol ? html`<span class="chip" style="height:18px;line-height:18px;font-size:10.5px;padding:0 6px">${kids}</span>` : ''}
              ${issue ? html`<span class="ol-row__issue" title="${issue}">${icon('warn', 14)}</span>` : ''}
              ${x.lockEdit ? html`<span class="faint" title="Locked in Drafts">${icon('lock', 12)}</span>` : ''}
              <span class="rule-ico rule-ico--${x.rule} rule-ico--sm">${icon(GW.data.rules[x.rule].icon, 12)}</span>
            </button>
            <button class="icon-btn icon-btn--sm ol-row__more" aria-label="More actions for ${x.title}" aria-haspopup="menu" aria-expanded="${GW.tf(menuOpen)}" ${on('click', 'TemplateBuilder.toggleRowMenu', x.id)}>${icon('kebab', 16)}</button>
          </div>
          ${menuOpen ? html`<div class="menu" role="menu" style="right:4px;${visible.length > 5 && vi >= visible.length - 3 ? 'bottom:100%' : 'top:100%'};width:200px">
            ${L < 3 && n < MAX ? html`<button class="menu__item" role="menuitem" ${on('click', 'TemplateBuilder.addSub', x.id)}>${icon('plus')}Add subsection</button>` : ''}
            <button class="menu__item" role="menuitem" ${on('click', 'TemplateBuilder.duplicate', x.id)}>${icon('copy')}Duplicate</button>
            <button class="menu__item" role="menuitem" ${attr('disabled', prevSibling(secs, i) < 0)} ${on('click', 'TemplateBuilder.moveUp', x.id)}>${icon('arrowUp')}Move up</button>
            <button class="menu__item" role="menuitem" ${attr('disabled', nextSibling(secs, i) < 0)} ${on('click', 'TemplateBuilder.moveDown', x.id)}>${icon('arrowDown')}Move down</button>
            <div class="menu__divider"></div>
            <button class="menu__item menu__item--danger" role="menuitem" ${on('click', 'TemplateBuilder.remove', x.id)}>${icon('trash')}Delete</button>
          </div>` : ''}
        </li>`;
      });

      let right = '';
      if (browse) {
        const parent = browse.mode === 'sub' ? secs.find((x) => x.id === browse.parent) : null;
        right = GW.SectionLibraryBrowser({ browse: browse, parent: parent, forcedLevel: parent ? Math.min(3, lv(parent) + 1) : 0, ta: s.ta, disease: s.disease, libQ: s.libQ, libLevel: s.libLevel, libAll: s.libAll, existing: secs.map((x) => x.title.toLowerCase()), canClose: n > 0, activeTitle: sec ? sec.title : '' });
      } else if (sec) {
        const F = GW.tagFiltersFor(sec.filters, s.ta, s.disease);
        const matches = GW.matchPastGrants(F);
        const chosen = sec.rule === 'specific' ? (GW.data.pastGrants.find((g) => g.id === sec.grantId) || null) : (matches[0] || null);
        let k = idx - 1; while (k >= 0 && lv(secs[k]) >= lv(sec)) k--;
        const libEntry = GW.data.sectionLibrary.find((e) => e.title.toLowerCase() === sec.title.toLowerCase());
        right = GW.SectionConfig({ sec: sec, idx: idx, n: n, ruleOpen: s.ruleOpen, F: F, ta: s.ta, disease: s.disease, matches: matches, chosen: chosen,
          parentTitle: lv(sec) > 1 && k >= 0 ? secs[k].title : '', libCount: libEntry ? libEntry.count : 0,
          levelOptions: [1, 2, 3].map((L) => ({ value: String(L), label: ['H1 (Section)', 'H2 (Subsection)', 'H3 (Sub-subsection)'][L - 1], disabled: L > (idx === 0 ? 1 : Math.min(3, lv(secs[idx - 1]) + 1)) })) });
      }
      const auto = html`<span class="auto-badge" title="Maintained by AI from ingested grants">${icon('sparkle', 11)}Auto-updated</span>`;
      return html`
        <div class="crumbs"><a href="#/templates">Templates</a> › ${s.isNew ? 'New template' : (s.name || 'Untitled template')}</div>
        <div class="page-head">
          <div><h2>${s.isNew && !s.name ? 'New Template' : (s.name || 'Untitled template')}</h2>
            <div class="row" style="gap:6px;font-size:12px;color:var(--gw-ink-muted);margin-top:2px"><span style="width:8px;height:8px;border-radius:50%;background:${s.dirty || (s.isNew && !s.savedOnce) ? 'var(--gw-unsaved)' : 'var(--gw-success)'}"></span>${saveText}</div></div>
          <div class="row" style="gap:12px">
            ${issues ? html`<span class="chip chip--warning">${icon('warn', 14)}${issues} ${issues === 1 ? 'section needs' : 'sections need'} setup</span>` : ''}
            <a class="btn btn--outlined" href="#/templates">Cancel</a>
            <button class="btn btn--primary" ${attr('disabled', !valid)} ${on('click', 'TemplateBuilder.save')}>Save Template</button>
          </div>
        </div>
        <section class="card tpl-details">
          <div class="field"><label class="field__label" for="tpl-name">Template name *</label><input id="tpl-name" class="outlined-input" value="${s.name}" placeholder="e.g., Oncology – Quality Improvement Base" ${on('input', 'TemplateBuilder.setName')}></div>
          <div class="field"><label class="field__label" for="tpl-ta">Therapeutic area * ${auto}</label><select id="tpl-ta" class="outlined-select" ${on('change', 'TemplateBuilder.setTa')}>${GW.options([{ value: '', label: 'Select a therapeutic area' }].concat(['General (all TAs)'].concat(T.therapeuticAreas)), s.ta)}</select></div>
          <div class="field"><label class="field__label" for="tpl-dis">Disease state ${auto}</label><select id="tpl-dis" class="outlined-select" ${attr('disabled', !s.ta || s.ta === 'General (all TAs)')} ${on('change', 'TemplateBuilder.setDisease')}>${GW.options([{ value: '', label: s.ta && s.ta !== 'General (all TAs)' ? 'All ' + s.ta + ' diseases' : 'Select a TA first' }].concat((T.diseaseStates[s.ta] || []).map((d) => ({ value: d, label: T.recentlyAdded.indexOf(d) !== -1 ? d + '  (new)' : d }))), s.disease)}</select></div>
          <div class="field"><label class="field__label" for="tpl-fmt">Program format * ${auto}</label><select id="tpl-fmt" class="outlined-select" ${on('change', 'TemplateBuilder.setFormat')}>${GW.options([{ value: '', label: 'Select a format' }].concat(T.programFormats.map((f) => ({ value: f, label: T.recentlyAdded.indexOf(f) !== -1 ? f + '  (new)' : f }))), s.format)}</select></div>
          <div class="tpl-details__note">${icon('sparkle', 14)}<span>These lists update themselves. When a grant is ingested in the <a href="#/library">Library</a>, AI detects new therapeutic areas, disease states and formats and adds them here. <span class="faint">Recently added:</span> ${T.recentlyAdded.map((r) => html`<span class="chip" style="height:20px;line-height:20px">${r} <span class="badge-new badge-new--blue">NEW</span></span>`)}</span></div>
        </section>
        <div class="builder">
          <section class="card builder__outline" aria-label="Section outline">
            <div style="padding:16px 16px 10px;border-bottom:1px solid var(--gw-surface-4)">
              <div class="row" style="justify-content:space-between"><h3 style="font:500 14px var(--gw-font);text-transform:uppercase;letter-spacing:.04em">Section Outline</h3><span class="faint" style="font-size:12px">${n} / ${MAX}</span></div>
              <div class="progress" style="margin:8px 0"><div class="progress__bar" style="width:${Math.round(n / MAX * 100)}%"></div></div>
              <div class="row wrap" style="gap:10px;font-size:11.5px;color:var(--gw-ink-3)">${['ai', 'latest', 'specific', 'blank'].map((k) => html`<span class="row" style="gap:4px"><span class="rule-ico rule-ico--${k} rule-ico--sm">${icon(GW.data.rules[k].icon, 12)}</span>${GW.data.rules[k].label}</span>`)}</div>
            </div>
            ${n ? '' : html`<div class="empty" style="padding:24px 16px">No sections yet. Pick the first one from the section library on the right.</div>`}
            <ol class="outline">${outline}</ol>
            <div style="padding:12px 16px;border-top:1px solid var(--gw-surface-4)">
              <button class="btn btn--outlined" style="width:100%" ${attr('disabled', n >= MAX)} ${on('click', 'TemplateBuilder.addSection')}>${icon('plus', 16)}Add Section</button>
              <div class="faint" style="font-size:11.5px;margin-top:6px;text-align:center">Opens the section library · ${n >= MAX ? 'This template has reached the 50-section limit.' : (MAX - n) + ' of 50 sections remaining'}</div>
            </div>
          </section>
          <section class="card builder__pane">${right}</section>
        </div>
        ${s.ruleOpen || s.rowMenu ? html`<button class="click-away" tabindex="-1" aria-label="Close menu" ${on('click', 'TemplateBuilder.closeMenus')}></button>` : ''}`;
    }
  });

  function active(inst) { return inst.s.sections.find((x) => x.id === inst.s.activeId); }
  function patch(inst, fields) { inst.set({ dirty: true, sections: inst.s.sections.map((x) => x.id === inst.s.activeId ? Object.assign({}, x, fields) : x) }); }
  function filters(inst) { const s = active(inst); return JSON.parse(JSON.stringify(GW.tagFiltersFor(s.filters, inst.s.ta, inst.s.disease))); }
  function revealSection(inst, id) {
    const secs = inst.s.sections; const c = Object.assign({}, inst.s.collapsed);
    let k = secs.findIndex((x) => x.id === id); const L = lv(secs[k]);
    for (let j = k - 1, cur = L; j >= 0 && cur > 1; j--) { if (lv(secs[j]) < cur) { c[secs[j].id] = false; cur = lv(secs[j]); } }
    inst.set({ activeId: id, ruleOpen: false, browse: null, collapsed: c });
  }
  void tb;
})();
