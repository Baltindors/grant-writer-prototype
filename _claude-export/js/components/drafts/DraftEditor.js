/*
 * DraftEditor — "Web Assemble" editor for a generated draft.
 * Vue: views/grant-writer/DraftEditorView.vue
 *   ├─ DraftHeader.vue (status, template link, Save Draft, Export to .docx)
 *   ├─ DraftToc.vue (sticky contents, rule icons, "To write" badges)
 *   ├─ EditorToolbar.vue (undo/redo, Normal/Heading 2, B/I/U, lists, Insert ▾)
 *   ├─ DraftDocument.vue → one DraftSection.vue per section; rich text with TipTap (@tiptap/vue-3)
 *   │     section kinds: ai | latest (boilerplate) | blank | component (ProgramComponentsTable) | cover blocks | locked (read-only)
 *   ├─ SelectionBubble.vue (TipTap BubbleMenu: AI Assist, B, I) + AiAssistPopover.vue
 *   ├─ ImageLibraryDialog.vue, RegenerateSectionPanel.vue
 * Store: stores/draftEditor.ts ; API: GET/PUT /api/grant-writer/drafts/{id}, POST /drafts/{id}/assist, POST /drafts/{id}/export (→ .docx)
 */
(function () {
  const { html, icon, on, attr } = GW;
  const E = () => GW.data.editorDraft;
  let seq = 0;
  const ALT_CALLOUT = 'This QI initiative equips HIV clinics in the US and Europe to close gaps in coinfection care through baseline assessments, audit-feedback sessions with the Culturally Aware Communication Guide, collaborative summits, follow-up surveys, a multi-accredited on-demand video, an Online QI Navigator and abstract publication.';

  const ed = GW.component('DraftEditor', {
    state: (x) => ({
      active: 6, cursorSec: null, saved: 'Saved 2 minutes ago', exported: false,
      blocks: JSON.parse(JSON.stringify(GW.data.editorDraft.blocks)),
      insertOpen: false, aiFor: null, aiPrompt: '', aiBusy: null, focusBlock: null,
      selTb: null, assist: null, asPrompt: '', asChip: '', asTone: '', asToneOpen: false, asBusy: false,
      regenFor: null, rgPrompt: '', rgBusy: false, rgResult: null,
      overrides: {}, typed: {}, revs: {},
      imgOpen: false, imgQuery: '', imgSel: null, uploads: [], learners: {}, budget: GW.data.editorDraft.budget
    }),
    actions: {
      enter(e, el, q) {
        this.reset();
        if (q && q.demo === 'images') this.set({ imgOpen: true, imgSel: 'i1' });
        if (q && q.demo === 'regen') this.set({ regenFor: 13, rgPrompt: 'Lead with the safety gap around HBV-inactive two-drug regimens; keep it under 250 words', rgResult: 'Despite significant progress in HIV treatment, a critical safety gap has emerged: as clinicians move patients to newer two-drug regimens, many of which are HBV-inactive, HBV screening before the switch is inconsistent. [Regenerated following: “Lead with the safety gap around HBV-inactive two-drug regimens; keep it under 250 words”]' });
      },
      save() { this.set({ saved: 'Saved just now' }); GW.toast('Draft saved.'); },
      exportDocx() {
        this.set({ exported: true, saved: 'Saved just now' });
        const d = GW.data.drafts.find((x) => x.id === E().id); if (d) Object.assign(d, { status: 'Exported', progress: 'Exported today', date: 'Today' });
        GW.toast('Exporting ' + E().exportName + '. The draft is now marked Exported.', { kind: 'info' });
      },
      tocSelect(e, el, i) { e.preventDefault(); this.set({ active: Number(i) }); const t = document.getElementById('sec-' + i); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
      focusSec(e, el, i) { const n = Number(i); if (this.s.cursorSec !== n) this.set({ cursorSec: n, active: n }); },
      typed(e, el, i) { const n = Number(i); if (E().sections[n].type === 'blank' && !this.s.typed[n]) { const t = Object.assign({}, this.s.typed); t[n] = true; this.set({ typed: t }); } },
      fmt(e, el, cmd) { e.preventDefault(); const [c, v] = String(cmd).split(':'); try { document.execCommand(c, false, v || null); } catch (x) { /* noop */ } },

      // ---- selection toolbar + AI Assist popover
      selCheck(e, el, i) {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) { if (this.s.selTb) this.set({ selTb: null }); return; }
        const text = sel.toString().trim(); if (text.length < 3) return;
        const range = sel.getRangeAt(0); this.range = range.cloneRange();
        const r = range.getBoundingClientRect(); const ar = artBox();
        this.set({ selTb: { sec: Number(i), x: r.left - ar.left + r.width / 2, y: r.top - ar.top - 8, yb: r.bottom - ar.top + 10, text: text }, assist: null });
      },
      keepSel(e) { e.preventDefault(); },
      openSelAssist() { const t = this.s.selTb; if (t) this.set({ assist: { mode: 'sel', sec: t.sec, x: t.x, y: t.yb, text: t.text }, selTb: null, asPrompt: '', asChip: '', asTone: '', asToneOpen: false }); },
      draftWithAi(e, el, i) { const r = el.getBoundingClientRect(); const ar = artBox(); this.set({ assist: { mode: 'blank', sec: Number(i), x: r.left - ar.left + r.width / 2, y: r.bottom - ar.top + 8, text: '' }, selTb: null, asPrompt: '', asChip: '', asTone: '', asToneOpen: false }); },
      closeAssist() { this.stop('assist'); this.set({ assist: null, asBusy: false }); },
      asPrompt(e) { this.set({ asPrompt: e.target.value }); },
      asKey(e) { if (e.key === 'Enter') { e.preventDefault(); this.actions.runAssist(); } else if (e.key === 'Escape') this.set({ assist: null }); },
      asChip(e, el, c) { this.set({ asChip: this.s.asChip === c ? '' : c, asToneOpen: c === 'Change tone' ? this.s.asChip !== c : false }); },
      asTone(e, el, t) { this.set({ asTone: t, asChip: 'Change tone' }); },
      runAssist() {
        const a0 = this.s.assist; if (!a0 || !((this.s.asPrompt || '').trim() || this.s.asChip)) return;
        this.set({ asBusy: true });
        this.after('assist', 1200, () => {
          const a = this.s.assist; if (!a) return;
          const instr = (this.s.asPrompt || '').trim(); const chip = this.s.asChip; const tone = this.s.asTone;
          if (a.mode === 'sel') {
            const t = a.text; let out;
            if (chip === 'Make shorter') { const w = t.split(/\s+/); out = w.slice(0, Math.max(4, Math.round(w.length * 0.6))).join(' ').replace(/[,;:.]$/, '') + '.'; }
            else if (chip === 'Make longer') out = t + ' [AI-expanded detail, grounded in matching library grants, appears here.]';
            else if (chip === 'Change tone') out = ({ Formal: 'Notably, ', Persuasive: 'Critically, ', 'Plain language': 'Put simply, ', Urgent: 'Urgently, ' }[tone] || '') + t.charAt(0).toLowerCase() + t.slice(1);
            else if (chip === 'Fix grammar') out = t;
            else out = t + ' [Revised to: ' + instr + ']';
            try { const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(this.range); document.execCommand('insertText', false, out); } catch (x) { /* noop */ }
            this.set({ assist: null, asBusy: false });
            GW.toast('Selection rewritten. Press Ctrl+Z to undo.', { kind: 'info' });
          } else {
            const sec = E().sections[a.sec];
            setOverride(this, a.sec, ['[AI draft of “' + sec.title + '”, written from your core concept' + (instr ? ' following “' + instr + '”' : '') + (chip ? ' (' + chip.toLowerCase() + ')' : '') + '. Review and edit before export.]']);
            this.set({ assist: null, asBusy: false });
            GW.toast('Drafted “' + sec.title + '”. Review it before export.', { kind: 'info' });
          }
        });
      },

      // ---- Insert menu + custom blocks
      toggleInsert() { this.set({ insertOpen: !this.s.insertOpen, aiFor: null }); },
      closePops() { this.set({ insertOpen: false, aiFor: null }); },
      insertCallout() { addBlock(this, 'callout'); },
      insertQuote() { addBlock(this, 'quote'); },
      focusBlock(e, el, a) { if (this.s.focusBlock !== a.id) this.set({ focusBlock: a.id }); },
      askBlock(e, el, a) { const b = findBlock(this, a); this.set({ aiFor: this.s.aiFor === a.id ? null : a.id, aiPrompt: b.type === 'callout' ? '' : ({ image: 'Suggest caption & alt text', quote: 'Find a quote in the library' })[b.type], insertOpen: false, focusBlock: a.id }); },
      closeBlockAi() { this.set({ aiFor: null }); },
      blockChip(e, el, c) { this.set({ aiPrompt: c }); },
      blockPrompt(e) { this.set({ aiPrompt: e.target.value }); },
      runBlockAi(e, el, a) {
        this.set({ aiFor: null, aiBusy: a.id });
        this.after('block', 1500, () => {
          const b = findBlock(this, a);
          if (b.type === 'callout') Object.assign(b, { text: ALT_CALLOUT, rev: b.rev + 1 });
          else if (b.type === 'image') Object.assign(b, { caption: 'Figure. ' + ((b.item && b.item.desc) || 'Image') + '.', rev: b.rev + 1 });
          else Object.assign(b, { text: '“Death from HCV is not emphasized enough…”', attr: '– Dr. Brianna Norton, Einstein College of Medicine', rev: b.rev + 1 });
          this.set({ aiBusy: null });
          GW.toast(b.type === 'callout' ? 'AI rewrote the callout. Review it before saving.' : (b.type === 'image' ? 'Caption and alt text suggested. Review them before export.' : 'Quote found in the grant library. Confirm you have permission to use it.'), { kind: 'info' });
        });
      },
      trashBlock(e, el, a) {
        e.stopPropagation();
        const before = JSON.parse(JSON.stringify(this.s.blocks));
        const nb = Object.assign({}, this.s.blocks); nb[a.sec] = (nb[a.sec] || []).filter((x) => x.id !== a.id);
        const label = ({ callout: 'Target Callout', quote: 'Faculty Quote', image: 'Image' })[findBlock(this, a).type];
        this.set({ blocks: nb, aiFor: null, focusBlock: null });
        GW.toast(label + ' deleted.', { kind: 'neutral', undo: () => this.set({ blocks: before }) });
      },
      quoteImg(e, el, a) { const f = e.target.files && e.target.files[0]; if (!f) return; findBlock(this, a).img = URL.createObjectURL(f); GW.refresh(); },

      // ---- Image library
      openImages() { this.set({ insertOpen: false, aiFor: null, imgOpen: true, imgQuery: '', imgSel: null }); },
      closeImages() { this.set({ imgOpen: false, imgSel: null }); },
      imgQuery(e) { this.set({ imgQuery: e.target.value }); },
      imgPick(e, el, id) { this.set({ imgSel: id }); },
      imgInsert() { const m = allImages(this).find((x) => x.id === this.s.imgSel); if (m) addBlock(this, 'image', m); },
      imgDblInsert(e, el, id) { const m = allImages(this).find((x) => x.id === id); if (m) addBlock(this, 'image', m); },
      imgUpload(e) {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        let src = ''; try { src = URL.createObjectURL(f); } catch (x) { /* noop */ }
        const id = 'u' + (++seq);
        this.set({ uploads: [{ id: id, kind: '', src: src, file: f.name, desc: 'AI is describing this image…', section: 'Analyzing…', alt: 'Generating alt text…', tags: f.name, pending: true }].concat(this.s.uploads), imgSel: id, imgQuery: '' });
        e.target.value = '';
        this.after('upload', 1600, () => {
          const sec = E().sections[target(this)];
          this.s.uploads.forEach((u) => { if (u.id === id) Object.assign(u, { desc: '[AI-generated description of the uploaded image]', section: sec ? sec.title : 'Unassigned', alt: '[AI-generated alt text]', pending: false }); });
          GW.refresh(); GW.toast('Uploaded ' + f.name + ' to the image library. Review its AI metadata.');
        });
      },

      // ---- Regenerate panel
      regen(e, el, i) { this.set({ regenFor: Number(i), rgPrompt: '', rgBusy: false, rgResult: null, selTb: null, assist: null }); },
      closeRegen() { this.stop('regen'); this.set({ regenFor: null, rgResult: null, rgBusy: false }); },
      rgPrompt(e) { this.set({ rgPrompt: e.target.value }); },
      rgChip(e, el, c) { this.set({ rgPrompt: (this.s.rgPrompt ? this.s.rgPrompt.replace(/\s*$/, '') + '; ' : '') + c }); },
      runRegen() {
        const i = this.s.regenFor; const instr = (this.s.rgPrompt || '').trim(); const base = (paras(this, i)[0] || '');
        this.set({ rgBusy: true, rgResult: null });
        this.after('regen', 1500, () => {
          const first = base.split(/(?<=\.)\s/)[0] || base;
          this.set({ rgBusy: false, rgResult: instr ? (/shorter/i.test(instr) ? first : base) + ' [Regenerated following: “' + instr + '”]' : '[A fresh AI draft of “' + E().sections[i].title + '”, grounded in your concept and the matching library grants, appears here.]' });
        });
      },
      replaceRegen() {
        const i = this.s.regenFor; const prev = this.s.overrides[i];
        setOverride(this, i, [this.s.rgResult]);
        this.set({ regenFor: null, rgResult: null });
        GW.toast('Replaced “' + E().sections[i].title + '” with the new version.', { undo: () => setOverride(this, i, prev || null) });
      },

      // ---- Program Components table
      learners(e, el, id) { const l = Object.assign({}, this.s.learners); l[id] = e.target.value; this.set({ learners: l }); },
      budget(e) { this.set({ budget: e.target.value }); }
    },
    render(s) {
      const d = E(); const secs = d.sections;
      let page = 1; const pages = secs.map((x) => { if (x.level === 1 && d.pageBreakBefore.indexOf(x.title) !== -1) page += 1; return page; });
      const toWrite = secs.filter((x) => x.type === 'blank').length;
      const tgt = secs[target(this)];
      const TOC_ICON = { ai: ['sparkle', 'ai'], latest: ['refresh', 'latest'], blank: ['pencil', 'blank'], component: ['puzzle', 'ai'] };
      return html`
        <div class="crumbs"><a href="#/drafts">Drafts</a> › Editor</div>
        <div class="page-head" style="align-items:flex-start">
          <div class="grow">
            <h2>${d.title}</h2>
            <div class="row wrap" style="gap:6px 16px;margin-top:4px;font-size:12.5px;color:var(--gw-ink-muted)">
              <span class="status" style="color:${s.exported ? 'var(--gw-success)' : 'var(--gw-primary-700)'}"><span class="status__dot"></span>${s.exported ? 'Exported today' : 'Drafting'}</span>
              <span>Template: <a href="#/templates/${d.templateId}">${d.template}</a></span><span>${d.scope}</span><span>${s.saved}</span>
            </div>
          </div>
          <div class="row" style="gap:12px">
            <button class="btn btn--outlined" ${on('click', 'DraftEditor.save')}>Save Draft</button>
            <button class="btn btn--primary" ${on('click', 'DraftEditor.exportDocx')}>${icon('download', 16)}Export to .docx</button>
          </div>
        </div>
        <div class="editor">
          <nav class="card editor__toc" aria-label="Contents">
            <div style="padding:14px 16px 10px;border-bottom:1px solid var(--gw-surface-4)"><h3 style="font:500 14px var(--gw-font);text-transform:uppercase;letter-spacing:.04em">Contents</h3><div class="faint" style="font-size:12px">${secs.length} sections · ${toWrite} to write</div></div>
            <ol class="toc">${secs.map((x, i) => html`<li><a href="#sec-${i}" class="toc__item lvl${x.level} ${s.active === i ? 'is-active' : ''}" aria-current="${GW.tf(s.active === i)}" ${on('click', 'DraftEditor.tocSelect', String(i))}>
              <span class="grow toc__title">${x.title}</span>
              ${x.type === 'blank' ? html`<span class="chip chip--warning" style="height:18px;line-height:18px;font-size:10px;padding:0 6px">To write</span>` : ''}
              ${x.locked ? html`<span class="faint">${icon('lock', 12)}</span>` : ''}
              ${TOC_ICON[x.type] ? html`<span class="rule-ico rule-ico--${TOC_ICON[x.type][1]} rule-ico--sm">${icon(TOC_ICON[x.type][0], 12)}</span>` : ''}
            </a></li>`)}</ol>
          </nav>
          <div class="editor__doc">
            <div class="ed-toolbar" role="toolbar" aria-label="Formatting">
              <button class="icon-btn icon-btn--sm" aria-label="Undo" ${on('mousedown', 'DraftEditor.fmt', 'undo')}>${icon('undo', 16)}</button>
              <button class="icon-btn icon-btn--sm" aria-label="Redo" ${on('mousedown', 'DraftEditor.fmt', 'redo')}>${icon('redo', 16)}</button>
              <span class="rte__sep"></span>
              <button class="btn btn--text btn--xs" style="color:var(--gw-ink-2)" ${on('mousedown', 'DraftEditor.fmt', 'formatBlock:p')}>Normal</button>
              <button class="btn btn--text btn--xs" style="color:var(--gw-primary-700);font-weight:700;border-bottom:2px solid var(--gw-primary-700);border-radius:0" title="Heading 2: bold dark blue with a rule underneath" ${on('mousedown', 'DraftEditor.fmt', 'formatBlock:h3')}>Heading 2</button>
              <span class="rte__sep"></span>
              <button class="icon-btn icon-btn--sm" aria-label="Bold" ${on('mousedown', 'DraftEditor.fmt', 'bold')}><b>B</b></button>
              <button class="icon-btn icon-btn--sm" aria-label="Italic" ${on('mousedown', 'DraftEditor.fmt', 'italic')}><i>I</i></button>
              <button class="icon-btn icon-btn--sm" aria-label="Underline" ${on('mousedown', 'DraftEditor.fmt', 'underline')}><u>U</u></button>
              <span class="rte__sep"></span>
              <button class="icon-btn icon-btn--sm" aria-label="Bulleted list" ${on('mousedown', 'DraftEditor.fmt', 'insertUnorderedList')}>${icon('bullets', 16)}</button>
              <button class="icon-btn icon-btn--sm" aria-label="Numbered list" ${on('mousedown', 'DraftEditor.fmt', 'insertOrderedList')}>${icon('numbers', 16)}</button>
              <button class="icon-btn icon-btn--sm" aria-label="Clear formatting" ${on('mousedown', 'DraftEditor.fmt', 'removeFormat')}>${icon('clearFmt', 16)}</button>
              <span class="rte__sep"></span>
              <span style="position:relative">
                <button class="btn btn--outlined btn--sm" aria-haspopup="menu" aria-expanded="${GW.tf(s.insertOpen)}" ${on('click', 'DraftEditor.toggleInsert')}>${icon('plus', 14)}Insert${icon('chevronDown', 14)}</button>
                ${s.insertOpen ? html`<div class="menu" role="menu" style="top:100%;left:0;margin-top:4px;width:300px;max-height:none">
                  <div class="menu__head">Insert into “${tgt ? tgt.title : ''}”</div>
                  <button class="menu__item" role="menuitem" style="padding:8px 16px" ${on('click', 'DraftEditor.insertCallout')}><span class="rule-ico rule-ico--ai">${icon('target', 16)}</span><span><span style="display:block;font-weight:500">Target Callout</span><span class="muted" style="font-size:12px">Highlight a key message in a blue panel</span></span></button>
                  <button class="menu__item" role="menuitem" style="padding:8px 16px" ${on('click', 'DraftEditor.insertQuote')}><span class="rule-ico rule-ico--latest">${icon('quote', 16)}</span><span><span style="display:block;font-weight:500">Faculty Quote</span><span class="muted" style="font-size:12px">Headshot with a bordered pull quote</span></span></button>
                  <div class="menu__divider"></div>
                  <button class="menu__item" role="menuitem" style="padding:8px 16px" ${on('click', 'DraftEditor.openImages')}><span class="rule-ico rule-ico--latest">${icon('image', 16)}</span><span><span style="display:block;font-weight:500">Image</span><span class="muted" style="font-size:12px">Pick from the image library or upload</span></span></button>
                </div>` : ''}
              </span>
              <span class="grow"></span>
              <span class="faint" style="font-size:12px">Inserting into: ${tgt ? tgt.title : ''}</span>
            </div>
            <div class="page-wrap">
              <article id="gw-article" class="page">
                ${secs.map((x, i) => renderSection(this, s, x, i, pages))}
                ${s.selTb ? html`<div class="sel-tb" contenteditable="false" style="left:${Math.round(s.selTb.x)}px;top:${Math.round(s.selTb.y)}px">
                  <button class="sel-tb__ai" ${on('mousedown', 'DraftEditor.keepSel')} ${on('click', 'DraftEditor.openSelAssist')}>${icon('sparkle', 14)}AI Assist</button><span class="sel-tb__sep"></span>
                  <button class="sel-tb__btn" aria-label="Bold" ${on('mousedown', 'DraftEditor.fmt', 'bold')}><b>B</b></button><button class="sel-tb__btn" aria-label="Italic" ${on('mousedown', 'DraftEditor.fmt', 'italic')}><i>I</i></button>
                </div>` : ''}
                ${s.assist ? renderAssist(s, secs) : ''}
              </article>
              <div class="row" style="justify-content:space-between;font-size:12px;color:var(--gw-ink-faint);padding:10px 4px"><span>${secs.length} sections · ${toWrite} to write</span><span>Export keeps headings, lists and section order</span></div>
            </div>
          </div>
        </div>
        ${s.insertOpen || s.aiFor ? html`<button class="click-away" tabindex="-1" aria-label="Close menu" ${on('click', 'DraftEditor.closePops')}></button>` : ''}
        ${s.imgOpen ? GW.ImageLibraryDialog({ all: allImages(this), query: s.imgQuery, sel: s.imgSel, target: tgt ? tgt.title : '' }) : ''}
        ${s.regenFor !== null ? GW.RegeneratePanel({ title: secs[s.regenFor].title, current: paras(this, s.regenFor).join(' '), prompt: s.rgPrompt, busy: s.rgBusy, result: s.rgResult, sourceTags: d.sourceTags }) : ''}`;
    }
  });

  // ------------------------------------------------------------------ helpers
  function artBox() { const a = document.getElementById('gw-article'); return a ? a.getBoundingClientRect() : { left: 0, top: 0, width: 816 }; }
  function target(inst) { return inst.s.cursorSec !== null ? inst.s.cursorSec : inst.s.active; }
  function paras(inst, i) { return inst.s.overrides[i] || E().sections[i].paras; }
  function setOverride(inst, i, p) { const o = Object.assign({}, inst.s.overrides); if (p) o[i] = p; else delete o[i]; const r = Object.assign({}, inst.s.revs); r[i] = (r[i] || 0) + 1; inst.set({ overrides: o, revs: r }); }
  function findBlock(inst, a) { return (inst.s.blocks[a.sec] || []).find((x) => x.id === a.id); }
  function allImages(inst) { return inst.s.uploads.concat(GW.data.images); }
  function addBlock(inst, type, item) {
    const sec = E().sections[target(inst)];
    if (!sec || sec.type === 'component' || sec.type === 'group' || sec.cover || sec.locked) { inst.set({ insertOpen: false, imgOpen: false }); GW.toast('Click into an editable text section first, then insert the block.', { kind: 'info' }); return; }
    const id = type.charAt(0) + 'n' + (++seq);
    const blk = type === 'callout' ? { id, type, text: '', rev: 0 } : (type === 'quote' ? { id, type, text: '', attr: '', img: '', rev: 0 } : { id, type: 'image', item, caption: '', alt: item.alt, rev: 0 });
    const nb = Object.assign({}, inst.s.blocks); nb[sec.key] = (nb[sec.key] || []).concat([blk]);
    inst.set({ blocks: nb, insertOpen: false, imgOpen: false, imgSel: null, focusBlock: id });
    GW.toast((type === 'callout' ? 'Target Callout' : (type === 'quote' ? 'Faculty Quote' : 'Image')) + ' added to “' + sec.title + '”.');
  }

  function renderSection(inst, s, x, i, pages) {
    const editable = !x.locked && x.type !== 'component' && !x.cover && x.type !== 'group';
    const pb = i > 0 && x.level === 1 && E().pageBreakBefore.indexOf(x.title) !== -1;
    const showDraftBtn = x.type === 'blank' && !x.locked && !s.overrides[i] && !s.typed[i];
    const rev = s.revs[i] || 0;
    const body = paras(inst, i).map((p) => '<p>' + GW.esc(p) + '</p>').join('');
    const meta = [];
    if (x.type === 'ai') meta.push(html`<span class="meta-chip meta-chip--ai">${icon('sparkle', 12)}AI draft · grounded in your concept and ${x.sources} library grants</span>${!x.locked && !x.cover ? html`<button class="regen-pill" title="Regenerate this section with new instructions" ${on('click', 'DraftEditor.regen', String(i))}>${icon('refresh', 12)}Regenerate…</button>` : ''}`);
    if (x.type === 'latest') meta.push(html`<span class="meta-chip">${icon('refresh', 12)}Boilerplate · <span class="tag-mono">${x.tag}</span> · latest version${x.variant || ''}</span>`);
    if (x.type === 'blank') meta.push(html`<span class="meta-chip meta-chip--warn">${icon('pencil', 12)}To write · left blank by the template</span>`);
    if (x.type === 'component') meta.push(html`<span class="meta-chip">${icon('lock', 12)}Generated table · rows set by Drafting Wizard, Step 3 · text editable</span>`);
    if (x.locked) meta.push(html`<span class="meta-chip meta-chip--lock" title="The template locks this section in Drafts">${icon('lock', 12)}Locked by template · not editable</span>`);
    const H = x.level === 1 ? 'h2' : (x.level === 2 ? 'h3' : 'h4');
    return html`
      ${pb ? html`<div class="page-break" contenteditable="false" role="separator" aria-label="Page break"><span>${icon('file', 12)}Page break · Page ${pages[i]} begins</span></div>` : ''}
      <section id="sec-${i}" class="dsec ${x.cover ? 'dsec--cover' : ''} ${x.type === 'group' ? 'dsec--group' : ''}" data-key="sec-${x.key}" ${on('focusin', 'DraftEditor.focusSec', String(i))}>
        ${x.type !== 'group' ? html`<div class="dsec__meta" contenteditable="false">${meta}</div>` : ''}
        ${!x.cover && x.type !== 'group' ? GW.raw('<' + H + ' class="dsec__h dsec__h--' + x.level + '" contenteditable="' + (x.locked ? 'false' : 'true') + '" data-keep="h-' + x.key + '">' + GW.keep('h-' + x.key, x.title).s + '</' + H + '>') : ''}
        ${x.cover ? renderCover(x) : ''}
        ${showDraftBtn ? html`<div class="draft-ai" contenteditable="false"><button class="btn btn--outlined btn--sm" ${on('click', 'DraftEditor.draftWithAi', String(i))}>${icon('sparkle', 14)}Draft this for me with AI</button><span class="faint" style="font-size:12px">or click below and start typing.</span></div>` : ''}
        ${editable || x.locked ? html`<div class="dsec__body ${x.locked ? 'is-locked' : ''}" contenteditable="${GW.tf(!x.locked)}" role="textbox" aria-multiline="true" aria-readonly="${GW.tf(!!x.locked)}" aria-label="${x.title} text" data-keep="b-${x.key}-${rev}" data-ph="${x.placeholder || ''}"
            ${on('mouseup', 'DraftEditor.selCheck', String(i))} ${on('keyup', 'DraftEditor.selCheck', String(i))} ${on('input', 'DraftEditor.typed', String(i))}>${GW.keep('b-' + x.key + '-' + rev, GW.raw(body))}</div>` : ''}
        ${(s.blocks[x.key] || []).map((b) => GW.EditorBlock(b, x.key, { focused: s.focusBlock === b.id, aiOpen: s.aiFor === b.id, aiPrompt: s.aiPrompt, busy: s.aiBusy === b.id }))}
        ${x.after ? html`<div class="dsec__body" contenteditable="true" data-keep="after-${x.key}">${GW.keep('after-' + x.key, GW.raw(x.after.map((p) => '<p>' + GW.esc(p) + '</p>').join('')))}</div>` : ''}
        ${x.type === 'component' ? GW.ProgramComponentsTable({ rows: E().componentRows, learners: s.learners, budget: s.budget, primary: E().audiencePrimary, secondary: E().audienceSecondary }) : ''}
      </section>`;
  }
  function renderCover(x) {
    if (x.cover === 'header') return html`<div class="cov-header" contenteditable="false"><div class="cov-header__brand">PRIME<sup>®</sup></div><div class="cov-header__title">Care With Intention – A Transformative Global Quality Improvement Initiative to Optimize Treatment for HIV and Hepatitis Coinfection</div><div class="cov-header__sub">Full Educational Grant Proposal – [Submission date]</div></div>`;
    if (x.cover === 'partners') return html`<div class="cov-block" contenteditable="false"><div class="cov-block__h">Partners</div><div class="logo-grid">${x.items.map((g) => html`<span>${g}</span>`)}</div></div>`;
    if (x.cover === 'awards') return html`<div class="cov-block" contenteditable="false"><div class="cov-block__h">Multi-Awarded in Innovation, Leadership, Design, Research, and Outcomes</div><div class="awards">${x.awards.map((w) => html`<span class="awards__y">${w.years}</span><span>${w.name}</span>`)}</div></div>`;
    if (x.cover === 'conf') return html`<div class="cov-block" contenteditable="false"><div class="cov-block__h">Leading the Industry in Peer-Reviewed Publications &amp; Conference Presentations</div><div class="faint" style="font-size:12px;margin-bottom:8px">For more information: <span style="color:var(--gw-primary)">https://primece.com/publications</span></div><div class="logo-grid">${x.items.map((g) => html`<span>${g}</span>`)}</div></div>`;
    return html`<div class="cov-footer" contenteditable="false"><div><strong>Point of Contact:</strong> Cherilyn Heggen, PhD • Managing Director • <strong>Email:</strong> grants@primeinc.org</div><div><strong>Corporate Site:</strong> https://primece.com/ • <strong>Learner Portal:</strong> https://primeinc.org/</div><div style="margin-top:6px">Part of the Everyday Health Group</div><div class="faint">PRIME Education | MedPage Today | Everyday Health</div></div>`;
  }
  function renderAssist(s, secs) {
    const a = s.assist; const w = artBox().width || 816;
    const x = Math.round(Math.max(196, Math.min(w - 196, a.x)));
    const chips = a.mode === 'blank' ? ['Draft from the core concept', 'Use bullet points', 'Keep it under 150 words'] : ['Make shorter', 'Make longer', 'Change tone', 'Fix grammar'];
    const canRun = !!((s.asPrompt || '').trim() || s.asChip) && !s.asBusy;
    return html`<div class="assist" contenteditable="false" role="dialog" aria-label="AI Assist" style="left:${x}px;top:${Math.round(a.y)}px">
      <div class="row" style="justify-content:space-between"><span class="row" style="gap:6px;font-weight:500;color:var(--gw-primary-700)">${icon('sparkle', 16)}AI Assist</span><button class="icon-btn icon-btn--sm" aria-label="Close" ${on('click', 'DraftEditor.closeAssist')}>${icon('close', 14)}</button></div>
      <div class="muted" style="font-size:12px;margin:2px 0 8px">${a.mode === 'sel' ? 'Rewrite the selected text in “' + secs[a.sec].title + '”.' : 'Draft “' + secs[a.sec].title + '” from scratch, using your core concept and the template’s guidance.'}</div>
      ${a.mode === 'sel' ? html`<div class="assist__snip">“${a.text}”</div>` : ''}
      <label class="sr-only" for="as-prompt">Instructions for the AI</label>
      <input id="as-prompt" class="outlined-input" value="${s.asPrompt}" placeholder="${a.mode === 'blank' ? 'e.g., List the references cited above in AMA style' : 'e.g., Make this sound more urgent'}" ${on('input', 'DraftEditor.asPrompt')} ${on('keydown', 'DraftEditor.asKey')}>
      <div class="row wrap" style="gap:6px;margin-top:8px">${chips.map((c) => html`<button class="chip ${s.asChip === c ? 'chip--primary' : 'chip--outline'}" style="cursor:pointer" aria-pressed="${GW.tf(s.asChip === c)}" ${on('click', 'DraftEditor.asChip', c)}>${c === 'Change tone' ? 'Change tone ▾' : c}</button>`)}</div>
      ${s.asToneOpen ? html`<div class="row wrap" style="gap:6px;margin-top:6px"><span class="faint" style="font-size:12px">Tone:</span>${['Formal', 'Persuasive', 'Plain language', 'Urgent'].map((t) => html`<button class="chip ${s.asTone === t ? 'chip--primary' : 'chip--outline'}" style="cursor:pointer" ${on('click', 'DraftEditor.asTone', t)}>${t}</button>`)}</div>` : ''}
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">${s.asBusy ? html`<span class="row muted" style="gap:6px;font-size:12px;margin-right:auto">${icon('spinner', 14, 'spin')}Writing…</span>` : ''}<button class="btn btn--text btn--sm" ${on('click', 'DraftEditor.closeAssist')}>Cancel</button><button class="btn btn--primary btn--sm" ${attr('disabled', !canRun)} ${on('click', 'DraftEditor.runAssist')}>${a.mode === 'blank' ? 'Draft section' : 'Rewrite'}</button></div>
    </div>`;
  }
  void ed;
})();
