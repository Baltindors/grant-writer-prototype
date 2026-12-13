/*
 * TagFilterRows — "Source material · tag filters" rows (TA, Disease, Component, Supporter, Partner).
 * Vue: components/templates/TagFilterRows.vue — props: modelValue (Record<dim, string[]>), templateTa, templateDisease; emits update:modelValue.
 * Owning component implements: removeTag({k,v}), addTag(change event, k).
 */
(function () {
  const { html, icon, on } = GW;
  GW.tagFiltersFor = function (sectionFilters, tplTa, tplDisease) {
    const seed = { ta: tplTa && tplTa !== 'General (all TAs)' ? [tplTa] : [], disease: tplDisease ? [tplDisease] : [], component: [], supporter: [], partner: [] };
    return Object.assign({}, seed, sectionFilters || {});
  };
  GW.TagFilterRows = function (ns, F, tplTa, tplDisease) {
    const DIS = GW.data.taxonomy.diseaseStates;
    return html`<div class="tag-rows">${GW.data.tagDims.map((d) => {
      const sel = F[d.k] || [];
      let opts = d.opts;
      if (d.k === 'disease') { const tas = F.ta.length ? F.ta : Object.keys(DIS); opts = []; tas.forEach((t) => (DIS[t] || []).forEach((x) => { if (opts.indexOf(x) === -1) opts.push(x); })); }
      return html`<div class="tag-row">
        <span class="tag-row__label">${d.label}</span>
        <span class="tag-row__chips">
          ${sel.map((v) => html`<span class="chip chip--primary" style="padding-right:2px">${(d.k === 'ta' && v === tplTa) || (d.k === 'disease' && v === tplDisease) ? html`<span title="From the template" style="display:inline-flex">${icon('layers', 11)}</span>` : ''}${v}<button class="chip__x" style="width:20px;height:20px" aria-label="Remove ${v}" ${on('click', ns + '.removeTag', { k: d.k, v: v })}>${icon('close', 11)}</button></span>`)}
          ${sel.length ? '' : html`<span class="faint" style="font-size:12px;font-style:italic">Any ${d.any}</span>`}
        </span>
        <select class="outlined-select tag-row__add" aria-label="Add ${d.label}" ${on('change', ns + '.addTag', d.k)}>
          <option value="" selected>+ Add</option>${GW.options(opts.filter((o) => sel.indexOf(o) === -1), '')}
        </select>
      </div>`;
    })}</div>`;
  };
  /** Past grants matching every non-empty dimension, newest first. */
  GW.matchPastGrants = function (F) {
    const dims = ['ta', 'disease', 'component', 'supporter', 'partner'];
    return GW.data.pastGrants.filter((g) => dims.every((k) => { const sel = F[k] || []; return !sel.length || sel.some((v) => (g[k] || []).indexOf(v) !== -1); })).sort((a, b) => b.sort - a.sort);
  };
  /** Rough count of matching library passages (prototype heuristic for the AI Draft estimate). */
  GW.estimatePassages = function (F) {
    const factor = { ta: 0.4, disease: 0.45, component: 0.55, supporter: 0.65, partner: 0.7 };
    let pass = 420;
    Object.keys(factor).forEach((k) => { if ((F[k] || []).length) pass = pass * factor[k] * (1 + 0.15 * (F[k].length - 1)); });
    pass = Math.max(4, Math.round(pass));
    return { passages: pass, grants: Math.max(2, Math.min(58, Math.round(pass / 7))) };
  };
})();
