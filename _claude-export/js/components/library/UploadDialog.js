/*
 * UploadDialog — "Upload Historical Grant" (2 steps: Document & AI scan → Metadata tags).
 * Vue: components/library/UploadGrantDialog.vue (v-dialog) with UploadStepDocument.vue + UploadStepMetadata.vue
 * API:
 *   Stage 1  POST /api/grant-writer/grants/scan   (multipart .docx) -> { upload_id, title, therapeutic_area, disease_state, program_formats[], supporters[] }  each taxonomy item { id?, name, is_new, match_note }
 *   Ingest   POST /api/grant-writer/grants        { upload_id, title, ta, disease, formats[], supporters[], funding_status } -> 202 { grant_id }  (commits staged taxonomy, dispatches Horizon job)
 */
(function () {
  const { html, icon, on, attr } = GW;
  const T = () => GW.data.taxonomy;
  const lc = (x) => (x || '').toLowerCase();
  const has = (list, v) => list.some((x) => lc(x) === lc(v));

  const blank = () => ({
    open: false, step: 1, stage: 'empty', progress: 0, scanAt: 0, fileName: '', fileSize: '', error: '', dragOver: false,
    title: '', ta: null, disease: null, formats: [], supporters: [], status: 'Approved',
    openMenu: null, q: { ta: '', disease: '', formats: '', supporters: '' }, editing: null, fmtWarn: ''
  });

  const up = GW.component('UploadDialog', {
    state: blank,
    actions: {
      open(e, el, scenario) {
        this.reset();
        this.set({ open: true });
        if (scenario === 'scanning') { this.set({ fileName: GW.data.sampleUpload.fileName, fileSize: GW.data.sampleUpload.fileSize, stage: 'scanning', progress: 100 }); runScan(this); }
        if (scenario === 'review') { this.set(Object.assign({ fileName: GW.data.sampleUpload.fileName, fileSize: GW.data.sampleUpload.fileSize, progress: 100, step: 2, stage: 'scanned', scanAt: 5 }, scanResult())); }
      },
      close() { this.reset(); GW.refresh(); },
      onDragOver(e) { e.preventDefault(); if (!this.s.dragOver) this.set({ dragOver: true }); },
      onDragLeave() { this.set({ dragOver: false }); },
      onDrop(e) { e.preventDefault(); takeFile(this, e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files[0] : null); },
      onFile(e) { takeFile(this, e.target.files ? e.target.files[0] : null); e.target.value = ''; },
      useSample() { takeFile(this, { name: GW.data.sampleUpload.fileName, size: 2.3 * 1024 * 1024 }); },
      removeFile() { this.stop('up'); this.set({ stage: 'empty', progress: 0, scanAt: 0, fileName: '', fileSize: '', error: '' }); },
      goStep2() { if (this.s.stage === 'scanned') this.set({ step: 2 }); },
      replaceFile() { this.stop('up'); this.set({ step: 1, stage: 'empty', progress: 0, scanAt: 0, fileName: '', fileSize: '' }); },
      titleInput(e) { this.set({ title: e.target.value }); },
      setStatus(e, el, v) { this.set({ status: v }); },

      // ---- taxonomy field actions (see TaxonomyField.js)
      fieldFocus(e, el, field) { const q = Object.assign({}, this.s.q); q[field] = ''; this.set({ openMenu: field, q: q }); },
      fieldInput(e, el, field) { const q = Object.assign({}, this.s.q); q[field] = e.target.value; this.set({ openMenu: field, q: q }); },
      fieldBlur(e, el, field) { if (this.s.openMenu === field) { const q = Object.assign({}, this.s.q); if (field === 'ta' || field === 'disease') q[field] = ''; this.set({ openMenu: null, q: q }); } },
      pick(e, el, a) {
        e.preventDefault();
        const s = this.s; const q = Object.assign({}, s.q); q[a.field] = '';
        if (a.field === 'ta') {
          const keepDis = s.disease && (s.disease.isNew || (T().diseaseStates[a.value] || []).indexOf(s.disease.value) !== -1);
          this.set({ ta: { value: a.value, isNew: false, from: '' }, disease: keepDis ? s.disease : null, openMenu: null, q: q });
        } else if (a.field === 'disease') {
          this.set({ disease: s.disease && s.disease.isNew && s.disease.value === a.value ? s.disease : { value: a.value, isNew: false, from: '' }, openMenu: null, q: q });
        } else addChip(this, a.field, a.value);
      },
      addNew(e, el, field) {
        e.preventDefault();
        const s = this.s; const v = (s.q[field] || '').trim(); const q = Object.assign({}, s.q); q[field] = '';
        if (field === 'ta') this.set({ ta: { value: v, isNew: true, from: '' }, disease: null, openMenu: null, q: q });
        else if (field === 'disease') this.set({ disease: { value: v, isNew: true, from: '' }, openMenu: null, q: q });
        else addChip(this, field, v);
      },
      multiKey(e, el, field) {
        const s = this.s;
        if (e.key === 'Enter') { e.preventDefault(); addChip(this, field, s.q[field]); }
        else if (e.key === 'Backspace' && !s.q[field] && s[field].length) { const u = {}; u[field] = s[field].slice(0, -1); this.set(u); }
        else if (e.key === 'Escape') this.set({ openMenu: null });
      },
      removeChip(e, el, a) { const u = {}; u[a.field] = this.s[a.field].filter((x, j) => j !== a.i); this.set(u); },
      startEdit(e, el, a) { this.set({ editing: { field: a.field, i: a.i, text: this.s[a.field][a.i].value } }); },
      editInput(e) { this.s.editing.text = e.target.value; },
      editKey(e) { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } else if (e.key === 'Escape') this.set({ editing: null }); },
      editCommit(e, el, field) {
        const ed = this.s.editing; if (!ed) return;
        const master = field === 'formats' ? T().programFormats : T().supporters;
        const c = field === 'formats' ? GW.data.cleanFormat(ed.text) : { value: ed.text.trim(), removed: [] };
        const u = { editing: null };
        if (c.value) {
          const existing = master.find((m) => lc(m) === lc(c.value));
          u[field] = this.s[field].map((y, j) => j !== ed.i ? y : (existing ? { value: existing, isNew: false, from: '' } : { value: c.value, isNew: true, from: '' }));
        }
        if (field === 'formats') u.fmtWarn = warnFor(c.removed);
        this.set(u);
      },
      useSuggest() { this.set({ disease: { value: this.s.disease.similar, isNew: false, from: '' } }); },

      ingest() {
        const s = this.s;
        if (!isValid(s)) return;
        const newValues = [s.ta, s.disease].filter((x) => x && x.isNew).length + s.formats.filter((x) => x.isNew).length + s.supporters.filter((x) => x.isNew).length;
        const g = { id: 'gr' + Date.now(), title: s.title, file: s.fileName, ta: s.ta.value, disease: s.disease.value, supporters: s.supporters.map((x) => x.value), formats: s.formats.map((x) => x.value), status: s.status, date: 'Today', isFresh: true, newValues: newValues };
        GW.data.grants.forEach((x) => { x.isFresh = false; });
        GW.data.grants.unshift(g);
        this.reset();
        GW.startIngestion(g.id);
        GW.go('#/library');
      }
    },
    render(s) {
      if (!s.open) return '';
      const step2 = s.step === 2;
      const STEPS = ['Document & AI scan', 'Metadata tags'];
      return html`
        <div class="dialog-scrim">
          <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="up-title">
            <div class="dialog__head">
              <div class="grow">
                <h2 id="up-title" class="dialog__title">Upload Historical Grant</h2>
                <p class="muted" style="margin-top:6px;max-width:680px">Upload a finalized proposal. AI reads the title page and executive summary to fill the tags. After you confirm them, background ingestion starts and the grant is live right away.</p>
              </div>
              <button class="icon-btn" aria-label="Close" ${on('click', 'UploadDialog.close')}>${icon('close')}</button>
            </div>
            <ol class="stepper" aria-label="Upload steps" style="padding:8px 32px 16px">
              ${STEPS.map((l, i) => html`<li class="stepper__item ${i < s.step - 1 ? 'is-done' : ''}" ${GW.raw(i === s.step - 1 ? 'aria-current="step"' : '')}><span class="stepper__dot" aria-hidden="true">${i < s.step - 1 ? '✓' : i + 1}</span>${l}${i < STEPS.length - 1 ? html`<span class="stepper__line" aria-hidden="true"></span>` : ''}</li>`)}
            </ol>
            ${step2 ? renderStep2(s) : renderStep1(s)}
            ${renderFooter(s)}
          </div>
        </div>`;
    }
  });

  // ------------------------------------------------------------------ helpers
  function scanResult() {
    const r = JSON.parse(JSON.stringify(GW.data.sampleUpload.scan));
    return { title: r.title, ta: r.ta, disease: r.disease, formats: r.formats, supporters: r.supporters, status: r.status };
  }
  function takeFile(inst, file) {
    if (!file) return;
    if (!/\.docx$/i.test(file.name)) { inst.set({ stage: 'empty', error: '“' + file.name + '” isn’t a .docx file. Save it from Word as .docx and try again.', dragOver: false }); return; }
    const mb = file.size / (1024 * 1024);
    inst.set({ stage: 'uploading', progress: 0, scanAt: 0, fileName: file.name, fileSize: (mb < 0.1 ? '<0.1' : mb.toFixed(1)) + ' MB', error: '', dragOver: false });
    inst.every('up', 110, () => {
      const p = Math.min(100, inst.s.progress + 8);
      if (p >= 100) { inst.stop('up'); inst.set({ progress: 100, stage: 'scanning', scanAt: 0 }); runScan(inst); } else inst.set({ progress: p });
    });
  }
  function runScan(inst) {
    inst.every('up', 900, () => {
      const n = inst.s.scanAt + 1;
      if (n >= 5) { inst.stop('up'); inst.set(Object.assign({ scanAt: 5, stage: 'scanned' }, scanResult())); } else inst.set({ scanAt: n });
    });
  }
  function warnFor(removed) { return removed.length ? 'Removed “' + removed.join('”, “') + '”. Program formats can’t include a therapeutic area or disease state.' : ''; }
  function addChip(inst, field, raw) {
    const s = inst.s;
    const master = field === 'formats' ? T().programFormats : T().supporters;
    const c = field === 'formats' ? GW.data.cleanFormat(raw) : { value: (raw || '').trim(), removed: [] };
    const q = Object.assign({}, s.q); q[field] = '';
    const u = { q: q };
    if (field === 'formats') u.fmtWarn = warnFor(c.removed);
    if (c.value && !s[field].some((x) => lc(x.value) === lc(c.value))) {
      const existing = master.find((m) => lc(m) === lc(c.value));
      u[field] = s[field].concat([existing ? { value: existing, isNew: false, from: '' } : { value: c.value, isNew: true, from: '' }]);
    }
    inst.set(u);
  }
  function missing(s) {
    const m = [];
    if (!s.title.trim()) m.push('title');
    if (!s.ta) m.push('therapeutic area');
    if (!s.disease) m.push('disease state');
    if (!s.formats.length) m.push('program format');
    if (!s.supporters.length) m.push('supporter');
    return m;
  }
  const isValid = (s) => s.step === 2 && missing(s).length === 0;
  const newCount = (s) => [s.ta, s.disease].filter((x) => x && x.isNew).length + s.formats.filter((x) => x.isNew).length + s.supporters.filter((x) => x.isNew).length;

  function renderStep1(s) {
    const SCAN = GW.data.sampleUpload.scanSteps;
    const fileRow = html`
      <div class="file-row">
        ${GW.wordIcon()}
        <div class="grow" style="display:flex;flex-direction:column;gap:6px">
          <div class="row wrap" style="align-items:baseline;gap:4px 12px"><strong style="font-weight:500">${s.fileName}</strong><span class="muted" style="font-size:12px">${s.fileSize}</span></div>
          ${s.stage === 'uploading' ? html`<div class="row" style="gap:12px"><div class="progress grow" role="progressbar" aria-label="Upload progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.progress}"><div class="progress__bar" style="width:${s.progress}%"></div></div><span style="font:500 12px var(--gw-font);color:var(--gw-primary);min-width:88px">Uploading ${s.progress}%</span></div>` : html`<div class="row" style="gap:6px;font:500 12px/18px var(--gw-font);color:var(--gw-success)">${icon('check', 14)}Uploaded</div>`}
        </div>
        <button class="icon-btn" aria-label="Remove file" ${on('click', 'UploadDialog.removeFile')}>${icon('trash')}</button>
      </div>`;
    const drop = html`
      <div class="dropzone ${s.dragOver ? 'is-over' : ''}" ${on('dragover', 'UploadDialog.onDragOver')} ${on('dragleave', 'UploadDialog.onDragLeave')} ${on('drop', 'UploadDialog.onDrop')}>
        <span style="color:var(--gw-primary)">${icon('cloudUpload', 40)}</span>
        <div style="font:500 15px/22px var(--gw-font)">Drag and drop your .docx file here or <label class="link-btn" style="position:relative">Browse files<input class="file-input" type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" ${on('change', 'UploadDialog.onFile')}></label></div>
        <div class="muted" style="font-size:12px">Supported format: <strong style="font-weight:500;color:var(--gw-ink-2)">.docx</strong> only. Files are stored in PRIME’s private document storage.</div>
        <button class="btn btn--text btn--xs" ${on('click', 'UploadDialog.useSample')}>Prototype: use sample file</button>
        ${s.error ? html`<div role="alert" class="field__help field__help--error">${s.error}</div>` : ''}
      </div>`;
    return html`
      <div style="padding:4px 32px 28px;border-top:1px solid var(--gw-surface-4)">
        <h3 class="section-label">Document</h3>
        ${s.stage === 'empty' ? drop : fileRow}
        ${s.stage === 'scanning' || s.stage === 'scanned' ? html`
          <div class="panel-blue" role="status" aria-live="polite" style="margin-top:16px;padding:16px 20px">
            <div class="row" style="margin-bottom:10px;font:500 14px/20px var(--gw-font);color:var(--gw-primary-700)">${icon('sparkle', 16)}${s.stage === 'scanned' ? 'Scan complete' : 'AI is scanning the document…'}</div>
            <ul class="checklist">${SCAN.map((k, i) => {
              const done = i < s.scanAt; const active = s.stage === 'scanning' && i === s.scanAt;
              return html`<li class="${!done && !active ? 'is-pending' : ''}"><span class="st">${done ? icon('check', 16) : (active ? icon('spinner', 16, 'spin') : html`<span class="wait"></span>`)}</span><span>${k[0]}${done ? html`<span class="faint"> · ${k[1]}</span>` : ''}</span></li>`;
            })}</ul>
          </div>` : ''}
      </div>`;
  }

  function renderStep2(s) {
    const t = T();
    const lists = {
      ta: t.therapeuticAreas,
      disease: s.ta ? (s.disease && s.disease.isNew ? [s.disease.value] : []).concat(t.diseaseStates[s.ta.value] || []) : []
    };
    const single = (field, cfg) => {
      const q = (s.q[field] || '').trim();
      const opts = lists[field].filter((x) => !q || lc(x).indexOf(lc(q)) !== -1).map((x) => ({ value: x, isNew: s[field] && s[field].isNew && s[field].value === x }));
      return GW.TaxonomySingle(Object.assign({ ns: 'UploadDialog', field: field, id: 'f-' + field, value: s[field], q: s.q[field], open: s.openMenu === field && !(field === 'disease' && !s.ta), options: opts, canAdd: !!q && !has(lists[field], q), addLabel: 'Use “' + q + '” as a new ' + (field === 'ta' ? 'therapeutic area' : 'disease state') }, cfg));
    };
    const multi = (field, master, cfg) => {
      const q = (s.q[field] || '').trim();
      const cleaned = field === 'formats' ? GW.data.cleanFormat(q).value : q;
      const left = master.filter((m) => !s[field].some((x) => lc(x.value) === lc(m)) && (!cleaned || lc(m).indexOf(lc(cleaned)) !== -1));
      const canAdd = !!cleaned && !has(master.concat(s[field].map((x) => x.value)), cleaned);
      return GW.TaxonomyMulti(Object.assign({ ns: 'UploadDialog', field: field, id: 'f-' + field, chips: s[field], editing: s.editing && s.editing.field === field ? s.editing : null, q: s.q[field], open: s.openMenu === field, options: left, canAdd: canAdd, addLabel: 'Add “' + cleaned + '” as a new ' + (field === 'formats' ? 'format' : 'supporter') }, cfg));
    };
    const nc = newCount(s);
    const suggest = s.disease && s.disease.isNew && s.disease.similar && s.openMenu !== 'disease';
    return html`
      <div style="border-top:1px solid var(--gw-surface-4)">
        <div class="row wrap scan-summary">
          <span class="row" style="min-width:0"><span class="word-mini" aria-hidden="true">W</span><strong style="font-weight:500;color:var(--gw-ink)">${s.fileName}</strong> ${s.fileSize}</span>
          <span class="row" style="gap:6px;color:var(--gw-primary-700)">${icon('sparkle', 14)}Filled by AI from the title page and executive summary. Check each tag before ingesting.</span>
          <button class="btn btn--text btn--xs" style="margin-left:auto" ${on('click', 'UploadDialog.replaceFile')}>Replace file</button>
        </div>
        ${nc ? html`<div class="note-warn" role="note" style="margin:18px 32px 0">${icon('warn', 18)}<span><strong style="font-weight:500">${nc} values aren’t in PRIME’s controlled lists yet</strong> and are marked <span class="badge-new">NEW</span>. Keep, rename, remove, or swap them for an existing value. They’re added to the master lists only when you click Process &amp; Ingest; cancelling discards them.</span></div>` : ''}
        <fieldset class="meta-grid">
          <legend class="sr-only">Metadata tags</legend>
          <div class="field" style="grid-column:1/-1">
            <label class="field__label" for="f-title">Grant title *</label>
            <div class="field__control"><input id="f-title" class="field__input" type="text" value="${s.title}" placeholder="Grant title" ${on('input', 'UploadDialog.titleInput')}></div>
          </div>
          ${single('ta', { label: 'Therapeutic area (TA) *', hint: '· single', placeholder: 'Search therapeutic areas' })}
          ${single('disease', { label: 'Disease state *', hint: '· single, filtered by TA', placeholder: s.ta ? 'Search disease states in ' + s.ta.value : 'Select a TA first', disabled: !s.ta,
            after: suggest ? html`<div class="row wrap" style="gap:6px;margin-top:4px;font-size:12px;color:var(--gw-ink-2)">Similar existing value: <button class="chip chip--outline" style="cursor:pointer;color:var(--gw-primary);border-color:var(--gw-primary)" ${on('click', 'UploadDialog.useSuggest')}>Use “${s.disease.similar}”</button></div>` : '' })}
          ${multi('formats', t.programFormats, { label: 'Program format(s) *', hint: '· multiple · no therapeutic areas or disease states', placeholder: 'Search or add a format', warn: s.fmtWarn })}
          ${multi('supporters', t.supporters, { label: 'Supporter(s) *', hint: '· multiple', placeholder: 'Search or add a supporter', up: true })}
          <div class="field">
            <span id="status-label" class="field__label">Funding status *</span>
            <div class="seg seg--status" role="radiogroup" aria-labelledby="status-label" style="align-self:flex-start">
              <button class="seg__btn is-ok" role="radio" aria-checked="${GW.tf(s.status === 'Approved')}" ${on('click', 'UploadDialog.setStatus', 'Approved')}>${icon('check', 14)}Approved</button>
              <button class="seg__btn is-bad" role="radio" aria-checked="${GW.tf(s.status === 'Rejected')}" ${on('click', 'UploadDialog.setStatus', 'Rejected')}>${icon('close', 14)}Rejected</button>
            </div>
            <span class="field__help">Defaults to Approved. Every section inherits it.</span>
          </div>
          <p class="faint" style="grid-column:1/-1;font-size:12px">After you click Process &amp; Ingest, the grant is usable right away. Sections are matched in the background, and you can review them in the Library at any time.</p>
        </fieldset>
      </div>`;
  }

  function renderFooter(s) {
    const step2 = s.step === 2;
    let text = ''; let ok = false;
    if (!step2) {
      text = { empty: 'Upload a .docx to start the AI scan.', uploading: 'Uploading…', scanning: 'Scanning the document. This usually takes a few seconds.', scanned: '✓ Scan complete. Review the tags it found.' }[s.stage];
      ok = s.stage === 'scanned';
    } else {
      const m = missing(s); const nc = newCount(s);
      text = m.length ? 'Still needed: ' + m.join(', ') + '.' : (nc ? '✓ Ready. ' + nc + ' new values will be added to the master lists.' : '✓ Ready to process and ingest');
      ok = !m.length;
    }
    return html`
      <div class="dialog__foot">
        <span class="dialog__status ${ok ? 'ok' : ''}" role="status">${text}</span>
        <button class="btn btn--outlined" ${on('click', 'UploadDialog.close')}>Cancel</button>
        ${step2
          ? html`<button class="btn btn--primary" ${attr('disabled', !isValid(s))} ${on('click', 'UploadDialog.ingest')}>Process &amp; Ingest</button>`
          : html`<button class="btn btn--primary" ${attr('disabled', s.stage !== 'scanned')} ${on('click', 'UploadDialog.goStep2')}>Review tags</button>`}
      </div>`;
  }
})();
