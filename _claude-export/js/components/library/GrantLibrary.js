/*
 * GrantLibrary — Library tab: grant table, row ⋮ menu, inline ingestion progress, entry to Upload and Section Review.
 * Vue: views/grant-writer/LibraryView.vue (+ GrantLibraryTable.vue, IngestionProgress.vue)
 * Store: stores/grantLibrary.ts — grants[], ingesting{} updated by the Pusher "GrantIngestionProgressed / GrantIngested" events.
 */
(function () {
  const { html, icon, on, attr } = GW;

  const lib = GW.component('GrantLibrary', {
    state: () => ({ menu: null }),
    actions: {
      openUpload() { GW.get('UploadDialog').actions.open(); },
      toggleMenu(e, el, id) { this.set({ menu: this.s.menu === id ? null : id }); },
      closeMenu() { this.set({ menu: null }); },
      reviewSections(e, el, id) {
        this.set({ menu: null });
        const g = GW.data.grants.find((x) => x.id === id);
        if (g && g.sections) GW.get('SectionReviewDrawer').actions.open(null, null, id);
        else GW.toast(g && g.ingest ? 'Sections are still being processed.' : 'All sections in “' + g.title + '” are confirmed.', { kind: 'info' });
      },
      download(e, el, id) { const g = GW.data.grants.find((x) => x.id === id); this.set({ menu: null }); GW.toast('Downloading ' + g.file + '.', { kind: 'info' }); },
      reindex(e, el, id) { const g = GW.data.grants.find((x) => x.id === id); this.set({ menu: null }); GW.toast('Re-indexing “' + g.title + '”. It stays searchable while it’s processed.', { kind: 'info' }); },
      remove(e, el, id) {
        const g = GW.data.grants.find((x) => x.id === id);
        this.set({ menu: null });
        GW.confirm('Remove from library?', '“' + g.title + '” and its chunks will be removed from the semantic database, so new drafts can no longer draw on it. Drafts that already used its text keep it.', 'Remove', () => {
          GW.data.grants = GW.data.grants.filter((x) => x.id !== id);
          GW.toast('Removed “' + g.title + '” from the library.');
        });
      }
    },
    render(s) {
      const grants = GW.data.grants;
      const rows = grants.map((g, i) => {
        const menuUp = grants.length > 3 && i >= grants.length - 2;
        const ing = g.ingest;
        return html`
        <tr class="${g.isFresh ? 'is-highlight' : ''}" data-key="${g.id}">
          <td style="width:28%">
            <div class="row wrap"><a class="row-title" href="#/library">${g.title}</a>${g.isFresh && !ing ? html`<span class="badge-new badge-new--blue">NEW</span>` : ''}</div>
            <div class="row-file">${icon('file', 12)}${g.file}</div>
            ${ing ? html`
              <div role="status" aria-live="polite" style="margin-top:8px;max-width:320px">
                <div class="row" style="gap:6px;font:500 11.5px/16px var(--gw-font);color:var(--gw-primary)">${icon('spinner', 12, 'spin')}Ingesting · ${GW.data.sampleUpload.ingestStages[Math.min(ing.at, 3)]} (${Math.min(ing.at, 3) + 1} of 4)</div>
                <div class="progress" style="margin-top:5px" role="progressbar" aria-label="Ingestion progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((ing.at + 0.5) / 4 * 100)}"><div class="progress__bar" style="width:${Math.round((ing.at + 0.5) / 4 * 100)}%"></div></div>
              </div>` : ''}
            ${!ing && g.sections ? html`
              <div class="row wrap" style="gap:4px 10px;margin-top:6px;font-size:12px;color:var(--gw-ink-2)">
                <span>${g.sections.length} sections</span>
                ${GW.reviewCount(g) ? html`<span class="row" style="gap:4px;color:var(--gw-warning);font-weight:500"><span style="width:6px;height:6px;border-radius:50%;background:currentColor"></span>${GW.reviewCount(g)} need review</span>` : ''}
                <button class="btn btn--text btn--xs" ${on('click', 'GrantLibrary.reviewSections', g.id)}>Review sections</button>
              </div>` : ''}
          </td>
          <td>${g.ta}</td>
          <td>${g.disease}</td>
          <td><div class="row wrap" style="gap:4px">${g.supporters.map((x) => html`<span class="chip">${x}</span>`)}</div></td>
          <td><div style="display:flex;flex-direction:column;gap:2px">${g.formats.map((f) => html`<span>${f}</span>`)}</div></td>
          <td><span class="status" style="color:${g.status === 'Approved' ? 'var(--gw-success)' : 'var(--gw-error)'}"><span class="status__dot"></span>${g.status}</span></td>
          <td style="white-space:nowrap;color:var(--gw-ink-2)">${g.date}</td>
          <td class="actions">
            <button class="icon-btn" aria-label="More actions for ${g.title}" aria-haspopup="menu" aria-expanded="${GW.tf(s.menu === g.id)}" ${on('click', 'GrantLibrary.toggleMenu', g.id)}>${icon('kebab')}</button>
            ${s.menu === g.id ? html`
              <div class="menu ${menuUp ? 'up' : ''}" role="menu">
                <button class="menu__item" role="menuitem" ${on('click', 'GrantLibrary.reviewSections', g.id)}>${icon('list')}Review sections</button>
                <button class="menu__item" role="menuitem" ${on('click', 'GrantLibrary.download', g.id)}>${icon('download')}Download .docx</button>
                <button class="menu__item" role="menuitem" ${on('click', 'GrantLibrary.reindex', g.id)}>${icon('refresh')}Re-index document</button>
                <div class="menu__divider"></div>
                <button class="menu__item menu__item--danger" role="menuitem" ${on('click', 'GrantLibrary.remove', g.id)}>${icon('trash')}Remove from library</button>
              </div>` : ''}
          </td>
        </tr>`;
      });
      return html`
        <div class="crumbs">Scientific Affairs › Grant Writer › Library</div>
        <section class="card" aria-labelledby="lib-title">
          <div class="card__head">
            <div>
              <h2 id="lib-title" class="card__title">Grant Library (${grants.length})</h2>
              <p class="card__sub">Finalized historical grants, parsed and stored in the semantic database for retrieval when drafting new proposals.</p>
            </div>
            <button class="btn btn--primary" ${on('click', 'GrantLibrary.openUpload')}>${icon('upload', 16)}Upload Historical Grant</button>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr>
                <th scope="col">Grant Title</th><th scope="col">Therapeutic Area</th><th scope="col">Disease State</th><th scope="col">Supporter(s)</th>
                <th scope="col">Program Format(s)</th><th scope="col">Status</th><th scope="col" aria-sort="descending">Date Ingested ${icon('arrowDown', 12)}</th><th scope="col"><span class="sr-only">Actions</span></th>
              </tr></thead>
              <tbody>${rows}</tbody>
            </table>
            ${grants.length === 0 ? html`<div class="empty">No grants yet. Upload a finalized proposal to start the library.</div>` : ''}
          </div>
          <div class="pager"><label class="row">Rows per page <select class="outlined-select" style="width:72px;height:30px"><option>10</option><option>25</option></select></label><span>1–${grants.length} of ${grants.length}</span></div>
        </section>
        ${s.menu ? html`<button class="click-away" tabindex="-1" aria-label="Close menu" ${on('click', 'GrantLibrary.closeMenu')}></button>` : ''}
        ${GW.view('UploadDialog')}
        ${GW.view('SectionReviewDrawer')}`;
    }
  });

  /** Number of sections still needing review for a grant. */
  GW.reviewCount = (g) => (g.sections || []).filter((x) => x.needsReview && !x.resolved).length;

  /**
   * Simulates the Stage 2 Horizon job + Pusher broadcasts.
   * Vue: echo.private(`grants.${id}`).listen('GrantIngestionProgressed', …).listen('GrantIngested', …) inside the Pinia store.
   */
  GW.startIngestion = function (grantId, stepMs) {
    const g = GW.data.grants.find((x) => x.id === grantId);
    g.ingest = { at: 0 };
    lib.every('ingest', stepMs || 1800, () => {
      if (!g.ingest) { lib.stop('ingest'); return; }
      g.ingest.at += 1;
      if (g.ingest.at >= 4) {
        lib.stop('ingest');
        g.ingest = null;
        g.sections = JSON.parse(JSON.stringify(GW.data.sampleSections));
        GW.toast('“' + g.title + '” is live and ready to use in drafts. It was split into ' + g.sections.length + ' sections; ' + GW.reviewCount(g) + ' need a quick check when you have a moment.' + (g.newValues ? ' ' + g.newValues + ' new tag values were added to the master lists.' : ''), {
          title: 'Grant ingested', ms: 9000,
          action: { label: 'Review sections', run: () => GW.get('SectionReviewDrawer').actions.open(null, null, g.id) }
        });
      }
      GW.refresh();
    });
  };
})();
