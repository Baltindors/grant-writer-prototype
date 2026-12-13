/*
 * TemplateDirectory — Templates tab list.  Vue: views/grant-writer/TemplatesView.vue
 * API: GET /api/grant-writer/templates ; POST /templates/{id}/duplicate ; DELETE /templates/{id}
 */
(function () {
  const { html, icon, on } = GW;
  /** Section counts by rule (computed from a preset when the template has one). */
  GW.templateCounts = function (t) {
    const secs = t.sections || (t.preset ? GW.data.templatePresets[t.preset] : null);
    if (!secs) return t.counts;
    const c = (r) => secs.filter((x) => x.rule === r).length;
    return { sections: secs.length, ai: c('ai'), bp: c('latest') + c('specific'), blank: c('blank') };
  };
  GW.component('TemplateDirectory', {
    state: () => ({ ta: 'All', query: '', menu: null }),
    actions: {
      setTa(e, el, v) { this.set({ ta: v }); },
      query(e) { this.set({ query: e.target.value }); },
      toggleMenu(e, el, id) { this.set({ menu: this.s.menu === id ? null : id }); },
      closeMenu() { this.set({ menu: null }); },
      duplicate(e, el, id) {
        const list = GW.data.templates; const i = list.findIndex((x) => x.id === id); const t = list[i];
        const copy = JSON.parse(JSON.stringify(t));
        Object.assign(copy, { id: t.id + '-c' + Date.now(), name: t.name + ' (Copy)', updated: 'Today', by: 'L. Sanchez', fresh: true });
        if (t.preset) copy.sections = JSON.parse(JSON.stringify(t.sections || GW.data.templatePresets[t.preset]));
        list.splice(i + 1, 0, copy);
        this.set({ menu: null });
        GW.toast('Duplicated as “' + copy.name + '”');
      },
      remove(e, el, id) {
        const t = GW.data.templates.find((x) => x.id === id);
        this.set({ menu: null });
        GW.confirm('Delete template?', '“' + t.name + '” will be removed. Drafts already created from it keep their sections.', 'Delete', () => {
          GW.data.templates = GW.data.templates.filter((x) => x.id !== id);
          GW.toast('Deleted “' + t.name + '”');
        });
      }
    },
    render(s) {
      const TA = ['All', 'Oncology', 'Infectious Disease', 'Cardiology', 'General (all TAs)'];
      const q = s.query.toLowerCase().trim();
      const all = GW.data.templates;
      const rows = all.filter((t) => (s.ta === 'All' || t.ta === s.ta) && (!q || (t.name + ' ' + t.format).toLowerCase().indexOf(q) !== -1));
      return html`
        <div class="crumbs">Scientific Affairs › Grant Writer › Templates</div>
        <section class="card">
          <div class="card__head">
            <div><h2 class="card__title">Templates (${all.length})</h2><p class="card__sub">Section structures and automation rules used to generate new drafts.</p></div>
            <a class="btn btn--primary" href="#/templates/new">${icon('plus', 16)}Build New Template</a>
          </div>
          <div class="row wrap" style="gap:12px 20px;padding:0 32px 16px">
            <label class="topbar__search" style="flex:0 1 300px;min-width:200px">${icon('search', 16)}<span class="sr-only">Search templates</span><input type="search" placeholder="Search templates" value="${s.query}" ${on('input', 'TemplateDirectory.query')}></label>
            <div class="row wrap" role="group" aria-label="Filter by therapeutic area">${TA.map((t) => html`<button class="chip ${s.ta === t ? 'chip--primary' : ''}" style="cursor:pointer;font-weight:700;font-size:10.5px;letter-spacing:.05em;text-transform:uppercase;height:30px" aria-pressed="${GW.tf(s.ta === t)}" ${on('click', 'TemplateDirectory.setTa', t)}>${t === 'All' ? 'All areas' : t}</button>`)}</div>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Template</th><th>Therapeutic Area</th><th>Program Format</th><th>Sections</th><th>Last Updated</th><th><span class="sr-only">Actions</span></th></tr></thead>
              <tbody>${rows.map((t, i) => {
                const c = GW.templateCounts(t);
                return html`<tr class="${t.fresh ? 'is-highlight' : ''}" data-key="${t.id}">
                  <td><div class="row wrap"><a class="row-title" href="#/templates/${t.id}">${t.name}</a>${t.fresh ? html`<span class="badge-new badge-new--blue">NEW</span>` : ''}</div></td>
                  <td>${t.ta}</td><td>${t.format}</td>
                  <td><div>${c.sections} sections</div><div class="row wrap" style="gap:4px;margin-top:4px"><span class="chip chip--primary">${icon('sparkle', 12)}${c.ai} AI</span><span class="chip">${icon('refresh', 12)}${c.bp} boilerplate</span><span class="chip">${icon('pencil', 12)}${c.blank} blank</span></div></td>
                  <td style="white-space:nowrap">${t.updated}<div class="faint" style="font-size:12px">${t.by}</div></td>
                  <td class="actions">
                    <button class="icon-btn" aria-label="More actions for ${t.name}" aria-haspopup="menu" aria-expanded="${GW.tf(s.menu === t.id)}" ${on('click', 'TemplateDirectory.toggleMenu', t.id)}>${icon('kebab')}</button>
                    ${s.menu === t.id ? html`<div class="menu ${rows.length > 3 && i >= rows.length - 2 ? 'up' : ''}" role="menu">
                      <a class="menu__item" role="menuitem" href="#/templates/${t.id}" style="text-decoration:none">${icon('pencil')}Edit template</a>
                      <button class="menu__item" role="menuitem" ${on('click', 'TemplateDirectory.duplicate', t.id)}>${icon('copy')}Duplicate</button>
                      <div class="menu__divider"></div>
                      <button class="menu__item menu__item--danger" role="menuitem" ${on('click', 'TemplateDirectory.remove', t.id)}>${icon('trash')}Delete</button>
                    </div>` : ''}
                  </td></tr>`;
              })}</tbody>
            </table>
            ${rows.length ? '' : html`<div class="empty">No templates match. Try another area or clear the search.</div>`}
          </div>
          <div class="pager"><span>1–${rows.length} of ${rows.length}</span></div>
        </section>
        ${s.menu ? html`<button class="click-away" tabindex="-1" aria-label="Close menu" ${on('click', 'TemplateDirectory.closeMenu')}></button>` : ''}`;
    }
  });
})();
