/*
 * DraftWizard — New Grant Draft: 1 Foundation · 2 Core Concept · 3 Components & Logistics · 4 Review & Generate, then Generating.
 * Vue: views/grant-writer/DraftWizardView.vue (v-stepper or custom stepper)
 *   ├─ WizardFoundation.vue  ├─ WizardCoreConcept.vue (rich text: TipTap)  ├─ WizardComponents.vue (ComponentPicker, PartnerCombobox, ConferenceFetch)
 *   ├─ WizardReview.vue      ├─ DraftSummaryRail.vue  └─ GenerationProgress.vue (listens to Pusher "DraftGenerationProgressed")
 * Store: stores/draftWizard.ts ; API: POST /api/grant-writer/drafts (202, async generation job)
 *        POST /api/grant-writer/conferences/lookup { url } -> { name, start_date, end_date }
 */
(function () {
  const { html, icon, on, attr } = GW;
  const D = () => GW.data;
  const words = (htmlStr) => { const t = (htmlStr || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').trim(); return t ? t.split(/\s+/).length : 0; };

  const wz = GW.component('DraftWizard', {
    state: () => ({
      step: 1, phase: 'form', t: 0, pre: true,
      name: 'MRD-Guided AML Pathway — 2027 Cycle', ta: 'Oncology', disease: 'AML', templateId: 't4',
      words: words(GW.data.sampleConcept),
      comps: { symposium: true, webcast: true, cases: true, baseline: true, auditfb: true }, catOpen: {},
      partners: ['MedPage Today', '[Medical society A]'], partnerQ: '', partnerOpen: false,
      conference: '68th ASH Annual Meeting', startDate: '2026-12-12', endDate: '2026-12-15',
      confUrl: 'https://www.hematology.org/meetings/annual-meeting', fetchState: 'done', optOff: {}
    }),
    actions: {
      enter(e, el, q) {
        this.reset();
        delete GW.docs.concept;
        const st = (q && q.step) || '1';
        if (st === 'gen') { this.set({ step: 4 }); startGen(this); } else this.set({ step: Math.max(1, Math.min(4, parseInt(st, 10) || 1)) });
      },
      goStep(e, el, n) { if (reachable(this.s, Number(n))) this.set({ step: Number(n) }); },
      back() { if (this.s.step > 1) this.set({ step: this.s.step - 1 }); },
      next() { if (stepValid(this.s, this.s.step) && this.s.step < 4) this.set({ step: this.s.step + 1 }); },
      name(e) { this.set({ name: e.target.value }); },
      ta(e) { const v = e.target.value; const keepT = D().wizardTemplates.some((x) => x.id === this.s.templateId && (x.ta === v || x.ta === 'General')); this.set({ ta: v, disease: (D().taxonomy.diseaseStates[v] || []).indexOf(this.s.disease) !== -1 ? this.s.disease : '', templateId: keepT ? this.s.templateId : '' }); },
      disease(e) { this.set({ disease: e.target.value }); },
      template(e) { this.set({ templateId: e.target.value, optOff: {} }); },
      concept(e, el) { this.set({ words: words(el.innerHTML) }); },
      fmt(e, el, cmd) { e.preventDefault(); try { document.execCommand(cmd, false, null); } catch (x) { /* noop */ } },
      toggleComp(e, el, id) { const m = Object.assign({}, this.s.comps); m[id] = !m[id]; this.set({ comps: m }); },
      toggleCat(e, el, id) { const m = Object.assign({}, this.s.catOpen); const open = m[id] !== undefined ? m[id] : id === 'live'; m[id] = !open; this.set({ catOpen: m }); },
      partnerFocus() { this.set({ partnerOpen: true }); },
      partnerBlur() { this.set({ partnerOpen: false, partnerQ: '' }); },
      partnerInput(e) { this.set({ partnerQ: e.target.value, partnerOpen: true }); },
      partnerPick(e, el, p) { e.preventDefault(); this.set({ partners: this.s.partners.concat([p]), partnerQ: '' }); },
      partnerRemove(e, el, p) { this.set({ partners: this.s.partners.filter((x) => x !== p) }); },
      confUrl(e) { this.set({ confUrl: e.target.value, fetchState: this.s.fetchState === 'loading' ? 'loading' : 'idle' }); },
      confKey(e) { if (e.key === 'Enter') { e.preventDefault(); this.actions.fetchConf(); } },
      fetchConf() {
        const u = (this.s.confUrl || '').trim(); if (!u || this.s.fetchState === 'loading') return;
        this.set({ fetchState: 'loading' });
        this.after('fetch', 1400, () => { const r = D().conferenceLookup(u); if (r.error) this.set({ fetchState: r.error }); else this.set({ fetchState: 'done', conference: r.conference, startDate: r.start, endDate: r.end }); });
      },
      conference(e) { this.set({ conference: e.target.value }); },
      startDate(e) { this.set({ startDate: e.target.value }); },
      endDate(e) { this.set({ endDate: e.target.value }); },
      toggleOpt(e, el, i) { const s = this.s; const secs = D().wizardSections(s.templateId); const m = Object.assign({}, s.optOff); m[i] = isIncluded(s, secs[i], Number(i)); this.set({ optOff: m }); },
      generate() { startGen(this); },
      openEditor() { GW.go('#/drafts/d0/edit'); }
    },
    render(s) {
      if (s.phase === 'gen') return renderGen(s);
      const tpl = D().wizardTemplates.find((x) => x.id === s.templateId);
      const labels = ['Foundation', 'Core Concept', 'Components & Logistics', 'Review & Generate'];
      const hints = [
        stepValid(s, 1) ? 'Next: write the core concept' : 'Name the draft and choose a TA, disease state and template',
        stepValid(s, 2) ? 'Next: components and logistics' : 'Add the core concept to continue',
        stepValid(s, 3) ? 'Next: review sections' : 'Select at least one program component',
        (() => { const inc = included(s); return inc.length + ' sections · ' + inc.filter((x) => x.rule === 'ai').length + ' drafted by AI · ' + inc.filter((x) => x.rule === 'blank').length + ' left for you to write'; })()
      ];
      return html`
        <div class="crumbs"><a href="#/drafts">Drafts</a> › New draft</div>
        <div class="page-head"><h2>New Grant Draft</h2><a class="btn btn--outlined" href="#/drafts">Cancel</a></div>
        <div class="wizard">
          <section class="card wizard__card">
            <div class="wizard__stepper">
              <div class="eyebrow">Step ${s.step} of 4</div>
              <ol class="wz-steps">${labels.map((l, i) => {
                const n = i + 1; const done = n < s.step; const cur = n === s.step;
                return html`<li class="wz-step ${done ? 'is-done' : ''} ${cur ? 'is-cur' : ''}"><div class="wz-step__bar"></div>
                  <button ${GW.raw(cur ? 'aria-current="step"' : '')} ${attr('disabled', !reachable(s, n) || cur)} ${on('click', 'DraftWizard.goStep', String(n))}><span class="wz-step__dot">${done ? '✓' : n}</span><span>${l}</span></button></li>`;
              })}</ol>
            </div>
            <div class="wizard__body">${[step1, step2, step3, step4][s.step - 1](s, tpl)}</div>
            <div class="wizard__foot">
              <button class="btn btn--text" ${attr('disabled', s.step === 1)} ${on('click', 'DraftWizard.back')}>${icon('chevronLeft', 16)}Back</button>
              <span class="grow muted" style="font-size:12.5px;text-align:right">${hints[s.step - 1]}</span>
              ${s.step < 4 ? html`<button class="btn btn--primary" ${attr('disabled', !stepValid(s, s.step))} ${on('click', 'DraftWizard.next')}>Next${icon('chevronRight', 16)}</button>`
                : html`<button class="btn btn--primary" ${on('click', 'DraftWizard.generate')}>${icon('sparkle', 16)}Generate Draft</button>`}
            </div>
          </section>
          ${summaryRail(s, tpl)}
        </div>`;
    }
  });

  // ------------------------------------------------------------------ logic
  function compsOn(s) { return D().components.filter((c) => s.comps[c.id]); }
  function rules(s) { const r = []; compsOn(s).forEach((c) => c.rules.forEach((x) => { if (r.indexOf(x) === -1) r.push(x); })); return r; }
  function isIncluded(s, sec, i) {
    if (sec.required) return true;
    if (s.optOff[i] !== undefined) return !s.optOff[i];
    if (sec.link === 'cases') return !!s.comps.cases;
    if (sec.link === 'partners') return s.partners.length > 0;
    return sec.title === 'Organizational Overview & Awards';
  }
  function included(s) { return s.templateId ? D().wizardSections(s.templateId).filter((x, i) => isIncluded(s, x, i)) : []; }
  function stepValid(s, n) {
    const v1 = !!(s.name.trim() && s.ta && s.disease && s.templateId);
    if (n === 1) return v1; if (n === 2) return v1 && s.words >= 1; if (n === 3) return v1 && s.words >= 1 && compsOn(s).length > 0; return true;
  }
  function reachable(s, n) { return n === 1 || stepValid(s, n - 1); }
  function startGen(inst) {
    const s = inst.s;
    const d = { id: 'dn' + Date.now(), name: s.name, meta: s.ta + ' · ' + s.disease + ' · ' + included(s).length + ' sections', template: (D().wizardTemplates.find((x) => x.id === s.templateId) || {}).name, date: 'Today', by: 'L. Sanchez', status: 'Generating', progress: 'Starting…', fresh: true };
    GW.data.drafts.forEach((x) => { x.fresh = false; }); GW.data.drafts.unshift(d);
    inst.set({ phase: 'gen', t: 0, genDraftId: d.id });
    inst.every('gen', 130, () => {
      const total = genTotal(inst.s); const t = inst.s.t + 1;
      inst.set({ t: Math.min(t, total) });
      d.progress = 'Drafting section ' + Math.min(included(inst.s).filter((x) => x.rule === 'ai').length, Math.ceil(t / 4)) + ' of ' + included(inst.s).length;
      if (t >= total) { inst.stop('gen'); d.status = 'Drafting'; d.progress = 'Not edited yet'; }
    });
  }
  const genDur = (s) => [5, 10, 6, Math.max(6, included(s).filter((x) => x.rule === 'ai').length * 3), 5, 6];
  const genTotal = (s) => genDur(s).reduce((a, b) => a + b, 0);

  // ------------------------------------------------------------------ steps
  function step1(s, tpl) {
    const T = D().taxonomy;
    const taTemplates = D().wizardTemplates.filter((x) => x.ta === s.ta);
    const secs = s.templateId ? D().wizardSections(s.templateId) : [];
    const cnt = (r) => secs.filter((x) => x.rule === r).length;
    return html`
      <h3 class="wizard__title">Foundation</h3>
      <p class="muted">Name the draft and choose the template that sets its structure. Templates are filtered by therapeutic area.</p>
      <div class="form-grid">
        <div class="field" style="grid-column:1/-1"><label class="field__label" for="wz-name">Internal draft name *</label><input id="wz-name" class="outlined-input" value="${s.name}" placeholder="e.g., MRD-Guided AML Pathway — 2027 Cycle" ${on('input', 'DraftWizard.name')}><span class="field__help">Only your team sees this name. It isn’t used in the proposal.</span></div>
        <div class="field"><label class="field__label" for="wz-ta">Therapeutic area *</label><select id="wz-ta" class="outlined-select" ${on('change', 'DraftWizard.ta')}>${GW.options([{ value: '', label: 'Select a therapeutic area' }].concat(T.therapeuticAreas), s.ta)}</select></div>
        <div class="field"><label class="field__label" for="wz-dis">Disease state *</label><select id="wz-dis" class="outlined-select" ${attr('disabled', !s.ta)} ${on('change', 'DraftWizard.disease')}>${GW.options([{ value: '', label: s.ta ? 'Select a disease state' : 'Select a TA first' }].concat(T.diseaseStates[s.ta] || []), s.disease)}</select><span class="field__help">${s.ta ? 'Showing disease states in ' + s.ta : 'Filtered by the therapeutic area'}</span></div>
        <div class="field" style="grid-column:1/-1"><label class="field__label" for="wz-tpl">Template *</label>
          <select id="wz-tpl" class="outlined-select" ${attr('disabled', !s.ta)} ${on('change', 'DraftWizard.template')}>
            ${GW.options([{ value: '', label: s.ta ? 'Select a template' : 'Select a TA first' }], s.templateId)}
            ${taTemplates.length ? html`<optgroup label="${s.ta} templates">${GW.options(taTemplates.map((x) => ({ value: x.id, label: x.name })), s.templateId)}</optgroup>` : ''}
            <optgroup label="General templates (any TA)">${GW.options(D().wizardTemplates.filter((x) => x.ta === 'General').map((x) => ({ value: x.id, label: x.name })), s.templateId)}</optgroup>
          </select><span class="field__help">Showing templates for ${s.ta || 'the selected TA'} plus general templates.</span></div>
      </div>
      ${tpl ? html`<div class="panel-blue row wrap" style="padding:14px 16px;gap:10px 16px;margin-top:18px">
        <div class="grow"><div class="eyebrow">Selected template</div><div style="font-weight:500;margin:2px 0 6px">${tpl.name}</div>
          <div class="row wrap" style="gap:6px"><span class="chip">${tpl.format}</span><span class="chip">${secs.length} sections</span><span class="chip chip--primary">${cnt('ai')} AI draft</span><span class="chip">${cnt('latest')} boilerplate</span><span class="chip">${cnt('blank')} blank</span><span class="chip">${secs.filter((x) => !x.required).length} optional</span></div></div>
        <a class="btn btn--text btn--sm" href="#/templates/${tpl.id === 't4' ? 't1' : tpl.id}">View template</a>
      </div>` : ''}`;
  }
  function step2(s) {
    const hint = s.words === 0 ? 'Required' : (s.words < 80 ? 'Short concepts give the AI less to ground on. Aim for 150–500 words.' : (s.words > 800 ? 'Long concepts are fine; the AI prioritizes the opening paragraphs.' : 'Good length'));
    const tb = (cmd, label, ico) => html`<button class="icon-btn icon-btn--sm" title="${label}" aria-label="${label}" ${on('mousedown', 'DraftWizard.fmt', cmd)}>${ico}</button>`;
    return html`
      <h3 class="wizard__title">Core Concept</h3>
      <p class="muted">This is the single most important input. Every AI-drafted section is grounded in it.</p>
      <div class="field" style="margin-top:18px">
        <span class="field__label" id="concept-label">Executive Summary / Core Concept *</span>
        <div class="rte">
          <div class="rte__bar">${tb('bold', 'Bold', html`<b>B</b>`)}${tb('italic', 'Italic', html`<i>I</i>`)}${tb('underline', 'Underline', html`<u>U</u>`)}<span class="rte__sep"></span>${tb('insertUnorderedList', 'Bulleted list', icon('bullets', 16))}${tb('insertOrderedList', 'Numbered list', icon('numbers', 16))}${tb('removeFormat', 'Clear formatting', icon('clearFmt', 16))}</div>
          <div class="rte__body" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="concept-label" data-keep="concept" data-ph="Paste or write the executive summary or core needs assessment…" ${on('input', 'DraftWizard.concept')}>${GW.keep('concept', GW.raw(D().sampleConcept))}</div>
          <div class="rte__foot"><span>${hint}</span><span>${s.words} words</span></div>
        </div>
        <span class="field__help">Provide the executive summary or core needs assessment here. The AI will use this text to ground the generation of the rest of the proposal.</span>
      </div>
      <div class="row wrap" style="gap:6px;margin-top:14px"><span class="eyebrow" style="margin-right:4px">Strong concepts cover</span>${['The clinical practice gap', 'Who the learners are', 'How the program closes the gap', 'The intended outcome'].map((x) => html`<span class="chip chip--outline">${icon('check', 12)}${x}</span>`)}</div>`;
  }
  function step3(s, tpl) {
    const r = rules(s); const qp = s.partnerQ.toLowerCase();
    const opts = D().taxonomy.partners.filter((p) => s.partners.indexOf(p) === -1 && (!qp || p.toLowerCase().indexOf(qp) !== -1));
    let host = 'the page'; try { host = new URL(s.confUrl).hostname.replace(/^www\./, ''); } catch (x) { /* keep */ }
    return html`
      <h3 class="wizard__title">Program Components &amp; Logistics</h3>
      <p class="muted">AI has pre-selected components from your Foundation and Core Concept. Review them, remove any that don’t fit, and add anything it missed. Each component adds its evaluation rules automatically.</p>
      <div style="margin-top:18px">${GW.ComponentPicker({ comps: s.comps, aiOn: s.pre, catOpen: s.catOpen, basis: s.ta + (s.disease ? ' · ' + s.disease : '') + (tpl ? ' · ' + tpl.name : '') + ' and your core concept' })}</div>
      ${r.length ? html`<div class="note-ok" style="margin-top:16px">${icon('checkCircle', 16)}<span><strong style="font-weight:500">${r.length} evaluation rules will be applied</strong> to the Outcomes Measurement Plan and Evaluation Methodology sections.</span></div>` : ''}
      <div class="field" style="margin-top:20px">
        <label class="field__label" for="wz-partner">Partners</label>
        <div class="field__control field__control--wrap">
          ${s.partners.map((p) => html`<span class="chip chip--lg chip--primary">${p}<button class="chip__x" aria-label="Remove ${p}" ${on('click', 'DraftWizard.partnerRemove', p)}>${icon('close', 12)}</button></span>`)}
          <input id="wz-partner" class="field__input" placeholder="Search historical partners" value="${s.partnerQ}" ${on('focusin', 'DraftWizard.partnerFocus')} ${on('focusout', 'DraftWizard.partnerBlur')} ${on('input', 'DraftWizard.partnerInput')}>
        </div>
        <span class="field__help">Partners are named in the Partner Roles and Recruitment sections.</span>
        ${s.partnerOpen && opts.length ? html`<ul class="menu" role="listbox" style="top:100%;left:0;width:min(360px,100%);margin-top:-18px">${opts.map((p) => html`<li class="menu__item" role="option" aria-selected="false" ${on('mousedown', 'DraftWizard.partnerPick', p)}>${p}</li>`)}</ul>` : ''}
      </div>
      <fieldset class="conf-box">
        <legend>Conference details <span class="faint">(optional)</span></legend>
        <div class="field">
          <label class="field__label" for="wz-url">Auto-fill from URL (Optional)</label>
          <div class="row" style="gap:8px">
            <input id="wz-url" class="outlined-input grow" inputmode="url" value="${s.confUrl}" placeholder="e.g., https://www.hematology.org/meetings/annual-meeting" ${on('input', 'DraftWizard.confUrl')} ${on('keydown', 'DraftWizard.confKey')}>
            <button class="btn btn--outlined" ${attr('disabled', s.fetchState === 'loading' || !s.confUrl.trim())} ${on('click', 'DraftWizard.fetchConf')}>${s.fetchState === 'loading' ? icon('spinner', 14, 'spin') : icon('link', 14)}${s.fetchState === 'loading' ? 'Fetching…' : 'Fetch Details'}</button>
          </div>
          <span class="field__help">Paste the conference’s meeting page. AI pulls the meeting name and dates into the fields below.</span>
        </div>
        <div class="form-grid" style="grid-template-columns:2fr 1fr 1fr;margin-top:12px">
          <div class="field"><label class="field__label" for="wz-conf">Target conference</label><input id="wz-conf" class="outlined-input" value="${s.conference}" placeholder="e.g., [Society annual meeting]" ${on('input', 'DraftWizard.conference')}></div>
          <div class="field"><label class="field__label" for="wz-start">Start date</label><input id="wz-start" type="date" class="outlined-input" value="${s.startDate}" ${on('input', 'DraftWizard.startDate')}></div>
          <div class="field"><label class="field__label" for="wz-end">End date</label><input id="wz-end" type="date" class="outlined-input" value="${s.endDate}" ${on('input', 'DraftWizard.endDate')}></div>
        </div>
        ${s.fetchState === 'done' ? html`<div class="note-ok" style="margin-top:10px">${icon('checkCircle', 16)}<span><strong style="font-weight:500">Details successfully extracted</strong> from ${host}. Review them before you continue.</span></div>` : ''}
        ${s.fetchState === 'invalid' || s.fetchState === 'notfound' ? html`<div class="field__help field__help--error" role="alert" style="margin-top:8px">${s.fetchState === 'invalid' ? 'Enter a full web address that starts with https://' : 'Couldn’t find event details on that page. Check the link or enter the details below.'}</div>` : ''}
        <p class="faint" style="font-size:12px;margin-top:8px">Used in the Timeline &amp; Milestones section when a live meeting is part of the program.</p>
      </fieldset>`;
  }
  function step4(s, tpl) {
    const secs = D().wizardSections(s.templateId);
    const RL = { ai: ['AI draft', 'sparkle', 'ai'], latest: ['Boilerplate', 'refresh', 'latest'], blank: ['Blank', 'pencil', 'blank'], component: ['Generated table', 'puzzle', 'ai'] };
    return html`
      <h3 class="wizard__title">Section Review</h3>
      <p class="muted">These sections come from <strong style="font-weight:500;color:var(--gw-ink)">${tpl.name}</strong>. Required sections are locked. Switch off any optional section you don’t need.</p>
      <div class="row" style="justify-content:space-between;margin:16px 0 8px;font-size:12px"><span class="eyebrow">Template sections</span><span class="faint">${included(s).length} of ${secs.length} included</span></div>
      <ol class="review-list">${secs.map((x, i) => {
        const inc = isIncluded(s, x, i); const r = RL[x.rule];
        let note = '';
        if (!x.required && x.link === 'cases' && s.optOff[i] === undefined && s.comps.cases) note = 'Included because you selected Clinical Case Challenges';
        if (!x.required && x.link === 'partners' && s.optOff[i] === undefined && s.partners.length) note = 'Included because you added partners';
        return html`<li class="review-row ${inc ? '' : 'is-off'}" data-key="r${i}">
          <span class="faint" style="width:22px;text-align:right;font-size:12px">${i + 1}</span>
          <span class="grow"><span class="review-row__title">${x.title}</span>${note ? html`<span style="display:block;font-size:11.5px;color:var(--gw-primary)">${note}</span>` : ''}</span>
          <span class="row" style="gap:6px;font-size:12px;color:var(--gw-ink-3);width:150px"><span class="rule-ico rule-ico--${r[2]} rule-ico--sm">${icon(r[1], 12)}</span>${r[0]}</span>
          <span style="width:140px;display:flex;justify-content:flex-end">${x.required ? html`<span class="chip">${icon('lock', 11)}Required</span>`
            : html`<button class="row" style="gap:8px;border:0;background:none;cursor:pointer;font-size:12px;color:var(--gw-ink-2)" role="switch" aria-checked="${GW.tf(inc)}" ${on('click', 'DraftWizard.toggleOpt', String(i))}>${inc ? 'Included' : 'Excluded'}<span class="switch switch--sm" aria-checked="${GW.tf(inc)}"><span class="switch__track"></span><span class="switch__knob"></span></span></button>`}</span>
        </li>`;
      })}</ol>`;
  }
  function summaryRail(s, tpl) {
    const c = compsOn(s); const r = rules(s); const inc = included(s);
    const row = (k, v, set) => html`<div class="sum-row"><dt>${k}</dt><dd style="color:${set ? 'var(--gw-ink)' : 'var(--gw-ink-faint)'}">${v}</dd></div>`;
    return html`<aside class="card wizard__rail">
      <h3 style="font:500 14px var(--gw-font);text-transform:uppercase;letter-spacing:.04em;margin-bottom:12px">Your Draft</h3>
      <dl style="margin:0">
        ${row('Draft name', s.name || 'Not set', !!s.name)}
        ${row('Therapeutic area · disease', s.ta ? s.ta + (s.disease ? ' · ' + s.disease : '') : 'Not set', !!s.ta)}
        ${row('Template', tpl ? tpl.name : 'Not selected', !!tpl)}
        ${row('Core concept', s.words ? s.words + ' words' : 'Not written yet', !!s.words)}
        ${row('Components', c.length ? c.map((x) => x.label).join(', ') : 'None selected', !!c.length)}
        ${row('Partners', s.partners.length ? s.partners.join(', ') : 'None', !!s.partners.length)}
        ${row('Sections', tpl ? inc.length + ' of ' + D().wizardSections(s.templateId).length + ' included' : '—', true)}
      </dl>
      ${r.length ? html`<div style="margin-top:14px"><div class="eyebrow" style="margin-bottom:6px">Evaluation rules</div><div class="row wrap" style="gap:4px">${r.map((x) => html`<span class="chip chip--success" style="height:22px;line-height:22px;font-size:11px">${x}</span>`)}</div></div>` : ''}
    </aside>`;
  }
  function renderGen(s) {
    const inc = included(s); const ai = inc.filter((x) => x.rule === 'ai');
    const DUR = genDur(s); const total = genTotal(s); const t = Math.min(s.t, total);
    let acc = 0, active = DUR.length, within = 0;
    for (let i = 0; i < DUR.length; i++) { if (t < acc + DUR[i]) { active = i; within = (t - acc) / DUR[i]; break; } acc += DUR[i]; }
    const aiNow = active > 3 ? ai.length : (active === 3 ? Math.min(ai.length, Math.floor(ai.length * within) + 1) : 0);
    const r = rules(s);
    const defs = [
      ['Reading your core concept', s.words + ' words · key themes extracted'],
      ['Querying the grant library', 'Matching approved ' + s.ta + ' · ' + s.disease + ' grants and related formats'],
      ['Pulling the latest boilerplate', inc.filter((x) => x.rule === 'latest').length + ' sections, e.g. Accreditation'],
      ['Drafting AI sections', active === 3 ? 'Section ' + aiNow + ' of ' + ai.length + ': ' + (ai[aiNow - 1] ? ai[aiNow - 1].title : '') : ai.length + ' sections grounded in your concept'],
      ['Building the Program Components table', compsOn(s).length + ' rows from your Step 3 selections'],
      ['Applying evaluation rules & assembling', r.length + ' rules · ' + inc.length + ' sections in template order']
    ];
    const done = s.t >= total;
    return html`
      <div class="crumbs"><a href="#/drafts">Drafts</a> › New draft</div>
      <section class="card gen-card" aria-live="polite">
        ${!done ? html`
          <h3 class="wizard__title">Generating your draft</h3>
          <p class="muted">Assembling <strong style="font-weight:500;color:var(--gw-ink)">${s.name}</strong> from ${(D().wizardTemplates.find((x) => x.id === s.templateId) || {}).name}, your core concept and the grant library.</p>
          <div style="margin:20px 0 8px"><div class="row" style="justify-content:space-between;font:500 12px var(--gw-font);color:var(--gw-primary);margin-bottom:6px"><span>${active < defs.length ? defs[active][0] + '…' : 'Done'}</span><span>${Math.round(t / total * 100)}%</span></div>
            <div class="progress" role="progressbar" aria-label="Generation progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(t / total * 100)}"><div class="progress__bar" style="width:${Math.round(t / total * 100)}%"></div></div></div>
          <ul class="checklist" style="margin-top:16px;gap:12px">${defs.map((d, i) => html`<li class="${i > active ? 'is-pending' : ''}"><span class="st">${i < active ? icon('check', 16) : (i === active ? icon('spinner', 16, 'spin') : html`<span class="wait"></span>`)}</span><span><span style="font-weight:${i === active ? 500 : 400}">${d[0]}</span><span class="detail">${d[1]}</span></span></li>`)}</ul>
          <div class="row wrap" style="justify-content:space-between;gap:12px;margin-top:24px;padding-top:16px;border-top:1px solid var(--gw-surface-4)"><span class="muted" style="font-size:12.5px">You can leave this page. The draft keeps generating and appears in Drafts when it’s ready.</span><a class="btn btn--text" href="#/drafts">Go to Drafts</a></div>`
        : html`
          <div style="text-align:center"><span style="color:var(--gw-success)">${icon('checkCircle', 48)}</span>
          <h3 class="wizard__title" style="margin-top:8px">Draft ready</h3>
          <p class="muted">“${s.name}” is assembled. Review the AI-drafted sections and complete the ones marked for writing.</p></div>
          <dl class="gen-stats"><div><dt>Sections</dt><dd>${inc.length}</dd></div><div><dt>AI drafted</dt><dd>${ai.length}</dd></div><div><dt>Boilerplate</dt><dd>${inc.filter((x) => x.rule === 'latest').length}</dd></div><div><dt>To write</dt><dd>${inc.filter((x) => x.rule === 'blank').length}</dd></div></dl>
          <div class="row" style="justify-content:center;gap:12px;margin-top:20px"><a class="btn btn--outlined" href="#/drafts">Back to Drafts</a><button class="btn btn--primary" ${on('click', 'DraftWizard.openEditor')}>Open in Editor</button></div>`}
      </section>`;
  }
  void wz;
})();
