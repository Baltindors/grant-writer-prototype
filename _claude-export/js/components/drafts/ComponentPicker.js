/*
 * ComponentPicker — Wizard Step 3: Section A (AI pre-selected) + Section B (available, grouped by master category).
 * Vue: components/drafts/ComponentPicker.vue — props: modelValue (selected ids), aiPicks (id → reason), basis; emits update:modelValue.
 * API: POST /api/grant-writer/drafts/suggest-components { ta, disease, template_id, concept } -> [{ component_id, reason }]
 * Owning component implements: toggleComp(id), toggleCat(catId).
 */
(function () {
  const { html, icon, on } = GW;
  GW.ComponentPicker = function (c) {
    // c: { comps:{id:true}, aiOn, catOpen:{}, basis }
    const D = GW.data; const AI = D.aiComponentPicks;
    const isAi = (id) => c.aiOn && !!AI[id];
    const catName = (id) => (D.componentCategories.find((k) => k.id === id) || {}).name || '';
    const sel = D.components.filter((x) => c.comps[x.id]).sort((a, b) => isAi(b.id) - isAi(a.id));
    const avail = D.components.filter((x) => !c.comps[x.id]);
    return html`
      <fieldset class="comp-fieldset">
        <legend class="sr-only">Program components *</legend>
        <section class="panel-blue comp-selected" aria-labelledby="sel-title">
          <div class="row wrap" style="justify-content:space-between;gap:8px">
            <h4 id="sel-title" class="row" style="gap:8px;font:500 15px/22px var(--gw-font);color:var(--gw-primary-700)">${icon('sparkle', 18)}AI pre-selected components</h4>
            <span class="chip chip--primary">${sel.length} selected</span>
          </div>
          <p class="muted" style="font-size:12.5px;margin:4px 0 12px">Detected from ${c.basis}. Click a card to remove it; it moves to Available components.</p>
          <div class="comp-grid">
            ${sel.map((x) => html`<label class="comp-card is-on" data-key="${x.id}">
              <input type="checkbox" checked ${on('change', 'DraftWizard.toggleComp', x.id)}>
              <span class="grow" style="display:flex;flex-direction:column;gap:4px">
                <span class="row wrap" style="gap:6px"><span style="font:500 13.5px/19px var(--gw-font)">${x.label}</span>
                  ${isAi(x.id) ? html`<span class="chip chip--primary" style="height:20px;line-height:20px;font-size:10.5px">${icon('sparkle', 11)}Auto-detected</span>` : html`<span class="chip" style="height:20px;line-height:20px;font-size:10.5px">Added by you</span>`}</span>
                <span class="faint" style="font-size:11.5px">${catName(x.cat)}</span>
                ${isAi(x.id) ? html`<span style="font-size:12px;font-style:italic;color:var(--gw-ink-3)">${AI[x.id]}</span>` : ''}
                <span class="row wrap" style="gap:4px">${x.rules.map((r) => html`<span class="chip chip--success" style="height:20px;line-height:20px;font-size:10.5px">${r}</span>`)}</span>
              </span>
            </label>`)}
          </div>
          ${sel.length ? '' : html`<div class="empty" style="padding:16px">No components selected. Add at least one from the list below.</div>`}
        </section>
        <section style="margin-top:18px" aria-labelledby="avail-title">
          <div class="row wrap" style="justify-content:space-between;gap:8px;margin-bottom:8px">
            <h4 id="avail-title" style="font:500 15px/22px var(--gw-font)">Available components</h4>
            <span class="faint" style="font-size:12px">${avail.length} more in the master list · click one to add it</span>
          </div>
          <div class="cat-list">${D.componentCategories.map((k) => {
            const items = avail.filter((x) => x.cat === k.id);
            const open = c.catOpen[k.id] !== undefined ? c.catOpen[k.id] : k.id === 'live';
            return html`<div class="cat" data-key="${k.id}">
              <button class="cat__head" aria-expanded="${GW.tf(open)}" ${on('click', 'DraftWizard.toggleCat', k.id)}>
                ${icon(open ? 'chevronDown' : 'chevronRight', 16)}<span class="grow" style="text-align:left;font-weight:500">${k.name}</span>
                ${c.aiOn && items.some((x) => AI[x.id]) ? html`<span class="chip chip--primary" style="height:20px;line-height:20px;font-size:10.5px">Removed AI pick</span>` : ''}
                <span class="faint" style="font-size:12px">${items.length} available</span>
              </button>
              ${open ? html`<div class="comp-grid comp-grid--compact">
                ${items.map((x) => html`<label class="comp-card ${isAi(x.id) ? 'was-ai' : ''}" data-key="${x.id}">
                  <input type="checkbox" ${on('change', 'DraftWizard.toggleComp', x.id)}>
                  <span class="grow" style="display:flex;flex-direction:column;gap:3px">
                    <span style="font:500 13px/18px var(--gw-font)">${x.label}</span>
                    <span class="comp-card__desc">${x.desc}</span>
                    ${isAi(x.id) ? html`<span style="font-size:11px;color:var(--gw-primary)">AI suggested · removed by you</span>` : ''}
                  </span>
                  <span class="comp-card__add">${icon('plus', 14)}Add</span>
                </label>`)}
                ${items.length ? '' : html`<div class="faint" style="font-size:12px;padding:8px">Every component in this category is already selected.</div>`}
              </div>` : ''}
            </div>`;
          })}</div>
        </section>
      </fieldset>`;
  };
})();
