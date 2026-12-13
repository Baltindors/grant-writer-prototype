/*
 * ScreenPicker — PROTOTYPE ONLY. Jumps straight to any state from the design canvas so reviewers (and Cursor) can check each screen.
 * Do not port to Vue.
 */
(function () {
  const { html, icon, on } = GW;
  const lib = (fn) => () => { GW.go('#/library'); setTimeout(fn, 30); };
  const sampleGrant = (phase) => () => {
    GW.go('#/library');
    setTimeout(() => {
      const s = GW.data.sampleUpload.scan;
      let g = GW.data.grants.find((x) => x.id === 'gr-sample');
      if (!g) {
        GW.data.grants.forEach((x) => { x.isFresh = false; });
        g = { id: 'gr-sample', title: s.title, file: GW.data.sampleUpload.fileName, ta: 'Oncology', disease: 'Higher-Risk MDS', supporters: ['Supporter A', 'Supporter J'], formats: ['Educational Learning Pathway', 'Clinical Case Challenge Series'], status: 'Approved', date: 'Today', isFresh: true, newValues: 3 };
        GW.data.grants.unshift(g);
      }
      if (phase === 'ingesting') { g.sections = null; GW.startIngestion(g.id, 2500); }
      else {
        GW.get('GrantLibrary').stop('ingest'); g.ingest = null; g.sections = g.sections || JSON.parse(JSON.stringify(GW.data.sampleSections));
        if (phase === 'review') GW.get('SectionReviewDrawer').actions.open(null, null, g.id);
        else GW.toast('“' + g.title + '” is live and ready to use in drafts. It was split into 15 sections; 3 need a quick check when you have a moment. 3 new tag values were added to the master lists.', { title: 'Grant ingested', ms: 9000, action: { label: 'Review sections', run: () => GW.get('SectionReviewDrawer').actions.open(null, null, g.id) } });
      }
      GW.refresh();
    }, 30);
  };
  const SCREENS = [
    ['Flow 1 — Grant Ingestion', [
      ['1 · Grant Library', () => GW.go('#/library')],
      ['2 · Upload — Step 1 Document', lib(() => GW.get('UploadDialog').actions.open())],
      ['3 · Upload — AI scan', lib(() => GW.get('UploadDialog').actions.open(null, null, 'scanning'))],
      ['4 · Upload — Step 2 Metadata tags', lib(() => GW.get('UploadDialog').actions.open(null, null, 'review'))],
      ['5 · Library — ingesting', sampleGrant('ingesting')],
      ['6 · Library — ingested (toast)', sampleGrant('ingested')],
      ['7 · Review sections drawer', sampleGrant('review')]
    ]],
    ['Flow 2 — Template Management', [
      ['1 · Template Directory', () => GW.go('#/templates')],
      ['2 · Builder — AI Draft section', () => GW.go('#/templates/t1?section=s2')],
      ['3 · Builder — Use Latest section', () => GW.go('#/templates/t1?section=s8')],
      ['4 · New template — Section Library', () => GW.go('#/templates/new')],
      ['5 · Builder — Project Design and Methods', () => GW.go('#/templates/t7?section=f_pd')],
      ['6 · Builder — nested outline (H2 active)', () => GW.go('#/templates/t7?section=f_na3')],
      ['7 · Builder — Cover Page blocks', () => GW.go('#/templates/t7?section=f_cov4')],
      ['8 · Builder — Use Specific (locked)', () => GW.go('#/templates/t1?section=s7')]
    ]],
    ['Flow 3 — Drafting', [
      ['1 · Drafts Directory', () => GW.go('#/drafts')],
      ['2 · Wizard — Step 1 Foundation', () => GW.go('#/drafts/new?step=1')],
      ['3 · Wizard — Step 2 Core Concept', () => GW.go('#/drafts/new?step=2')],
      ['4 · Wizard — Step 3 Components', () => GW.go('#/drafts/new?step=3')],
      ['5 · Wizard — Step 4 Review', () => GW.go('#/drafts/new?step=4')],
      ['6 · Generating the draft', () => GW.go('#/drafts/new?step=gen')],
      ['7 · Web Assemble editor', () => GW.go('#/drafts/d0/edit')],
      ['8 · Editor — Image Library', () => GW.go('#/drafts/d0/edit?demo=images')],
      ['9 · Editor — Regenerate panel', () => GW.go('#/drafts/d0/edit?demo=regen')]
    ]]
  ];
  const flat = []; SCREENS.forEach((g) => g[1].forEach((x) => flat.push(x)));
  GW.component('ScreenPicker', {
    state: () => ({ open: false }),
    actions: {
      toggle() { this.set({ open: !this.s.open }); },
      go(e, el, i) { GW.get('UploadDialog').reset(); GW.get('SectionReviewDrawer').s.open = false; GW.get('Toast').s.msg = ''; this.set({ open: false }); flat[Number(i)][1](); }
    },
    render(s) {
      let n = -1;
      return html`
        <div class="screen-picker">
          ${s.open ? html`<div class="screen-picker__panel" role="menu" aria-label="Prototype screens">
            ${SCREENS.map((g) => html`<div class="menu__head">${g[0]}</div>${g[1].map((x) => { n += 1; return html`<button class="menu__item" role="menuitem" ${on('click', 'ScreenPicker.go', String(n))}>${x[0]}</button>`; })}`)}
          </div>` : ''}
          <button class="btn btn--primary btn--sm" aria-expanded="${GW.tf(s.open)}" ${on('click', 'ScreenPicker.toggle')}>${icon('layers', 14)}Screens</button>
        </div>`;
    }
  });
})();
