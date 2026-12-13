/*
 * SectionReviewDrawer — post-ingest "Review sections": exception-first list with one categorized "Section type" dropdown.
 * Vue: components/library/SectionReviewDrawer.vue (v-navigation-drawer location="right" temporary width=760)
 * API: GET  /api/grant-writer/grants/{id}/sections               -> [{ id, level, heading, excerpt, section_type, grouping, needs_review, review_note }]
 *      PATCH /api/grant-writer/grants/{id}/sections  { updates:[{ id, section_type | new_section_type, confirmed }] }  (re-tags ES chunks)
 */
(function () {
  const { html, icon, on } = GW;
  GW.component('SectionReviewDrawer', {
    state: () => ({ open: false, grantId: null, filter: 'review', draft: {} }),
    actions: {
      open(e, el, grantId) {
        const g = GW.data.grants.find((x) => x.id === grantId);
        const draft = {};
        (g.sections || []).forEach((x) => { draft[x.id] = { type: x.type, resolved: !!x.resolved }; });
        GW.get('Toast').s.msg = '';
        this.set({ open: true, grantId: grantId, filter: 'review', draft: draft });
      },
      close() { this.set({ open: false }); },
      filter(e, el, f) { this.set({ filter: f }); },
      setType(e, el, id) { const d = Object.assign({}, this.s.draft); d[id] = { type: e.target.value, resolved: true }; this.set({ draft: d }); },
      confirm(e, el, id) { const d = Object.assign({}, this.s.draft); d[id] = Object.assign({}, d[id], { resolved: true }); this.set({ draft: d }); },
      save() {
        const g = GW.data.grants.find((x) => x.id === this.s.grantId);
        g.sections.forEach((x) => { const d = this.s.draft[x.id]; x.type = d.type; x.resolved = d.resolved; x.grouping = d.type === '__new' ? 'Other' : GW.data.groupOfSectionType(d.type); });
        const left = GW.reviewCount(g);
        this.set({ open: false });
        GW.toast(left ? 'Mappings saved. ' + left + ' sections still need review.' : 'Mappings saved. All ' + g.sections.length + ' sections re-tagged in the index.', { kind: left ? 'info' : 'ok' });
      }
    },
    render(s) {
      if (!s.open) return '';
      const g = GW.data.grants.find((x) => x.id === s.grantId);
      if (!g || !g.sections) return '';
      const secs = g.sections.map((x) => Object.assign({}, x, s.draft[x.id], { needs: x.needsReview && !s.draft[x.id].resolved }));
      const needCount = secs.filter((x) => x.needs).length;
      const flagged = secs.filter((x) => x.needsReview).length;
      const list = secs.filter((x) => s.filter === 'review' ? x.needsReview : !x.needsReview);
      const inherit = [['TA', g.ta], ['Disease', g.disease]].concat(g.formats.map((f) => ['Format', f]), g.supporters.map((f) => ['Supporter', f]), [['Status', g.status]]);
      const cats = GW.data.sectionTypeCategories;
      const card = (x) => {
        const isNew = x.type === '__new';
        return html`
          <li class="sec-card ${x.needs ? 'is-needs' : ''}" style="margin-left:${x.level === 2 ? 24 : 0}px" data-key="${x.id}">
            <div class="row wrap" style="gap:6px 10px">
              <span class="grow" style="font:500 14px/20px var(--gw-font)">${x.heading}</span>
              <span class="chip ${x.needs ? 'chip--warning' : 'chip--success'}">${x.needs ? 'Needs review' : 'Matched'}</span>
            </div>
            <p class="sec-card__excerpt">${x.excerpt}</p>
            <div class="row wrap" style="align-items:flex-end;gap:8px 12px">
              <label class="field__label" style="flex:1 1 280px;display:flex;flex-direction:column;gap:2px">Section type
                <select class="outlined-select" ${on('change', 'SectionReviewDrawer.setType', x.id)}>
                  ${cats.map((c) => html`<optgroup label="${c.name}">${GW.options(c.items, x.type)}</optgroup>`)}
                  ${GW.options([{ value: '__new', label: '+ Add “' + x.heading + '” as a new section type' }], x.type)}
                </select>
              </label>
              ${x.needs ? html`<button class="btn btn--outlined" ${on('click', 'SectionReviewDrawer.confirm', x.id)}>Confirm</button>` : ''}
            </div>
            ${x.needs ? html`<p class="sec-card__help">${x.help}</p>` : (isNew ? html`<p class="sec-card__help" style="color:var(--gw-ink-3)">This will be added as a new section type.</p>` : '')}
          </li>`;
      };
      return html`
        <button class="drawer-scrim" aria-label="Close" tabindex="-1" ${on('click', 'SectionReviewDrawer.close')}></button>
        <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="sd-title">
          <div class="drawer__head">
            <div class="grow"><h2 id="sd-title" class="drawer__title">Review sections</h2><p class="muted" style="margin-top:2px">${g.title}</p></div>
            <button class="icon-btn" aria-label="Close" ${on('click', 'SectionReviewDrawer.close')}>${icon('close')}</button>
          </div>
          <div style="padding:12px 28px;background:var(--gw-primary-50);border-bottom:1px solid #E3EDF8">
            <div style="font:500 11.5px/16px var(--gw-font);letter-spacing:.04em;text-transform:uppercase;color:var(--gw-primary-700);margin-bottom:6px">Every section inherits these tags</div>
            <div class="row wrap" style="gap:6px">${inherit.map((t) => html`<span class="chip chip--outline"><span class="faint">${t[0]}:</span> ${t[1]}</span>`)}</div>
          </div>
          <div class="row wrap" style="gap:10px 16px;padding:14px 28px 10px">
            <span style="font-size:13px;color:var(--gw-ink-2)">${needCount ? needCount + ' of ' + secs.length + ' sections need a quick check. The rest were matched automatically.' : 'All ' + secs.length + ' sections are matched.'}</span>
            <div class="seg" role="group" aria-label="Filter sections" style="margin-left:auto">
              <button class="seg__btn" aria-pressed="${GW.tf(s.filter === 'review')}" ${on('click', 'SectionReviewDrawer.filter', 'review')}>Needs review (${needCount})</button>
              <button class="seg__btn" aria-pressed="${GW.tf(s.filter === 'auto')}" ${on('click', 'SectionReviewDrawer.filter', 'auto')}>Auto-matched (${secs.length - flagged})</button>
            </div>
          </div>
          <ol class="drawer__body sec-list">${list.map(card)}</ol>
          <div class="drawer__foot">
            <span class="grow muted" style="font-size:12px">The grant is already live. Saving updates its section tags. New section types appear in the Template Builder.</span>
            <button class="btn btn--outlined" ${on('click', 'SectionReviewDrawer.close')}>Cancel</button>
            <button class="btn btn--primary" ${on('click', 'SectionReviewDrawer.save')}>Save mappings</button>
          </div>
        </aside>`;
    }
  });
})();
