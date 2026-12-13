/*
 * DraftsDirectory — Drafts tab (default tab). Statuses: Generating → Drafting → Exported.
 * Vue: views/grant-writer/DraftsView.vue ; API: GET /api/grant-writer/drafts, POST /drafts/{id}/duplicate, POST /drafts/{id}/export, DELETE /drafts/{id}
 */
(function () {
  const { html, icon, on, attr } = GW;
  const COLOR = { Generating: 'var(--gw-primary)', Drafting: 'var(--gw-primary-700)', Exported: 'var(--gw-success)' };
  GW.component('DraftsDirectory', {
    state: () => ({ filter: 'All', query: '', menu: null }),
    actions: {
      filter(e, el, f) { this.set({ filter: f }); },
      query(e) { this.set({ query: e.target.value }); },
      toggleMenu(e, el, id) { this.set({ menu: this.s.menu === id ? null : id }); },
      closeMenu() { this.set({ menu: null }); },
      open(e, el, id) { this.set({ menu: null }); GW.go('#/drafts/' + id + '/edit'); },
      duplicate(e, el, id) {
        const list = GW.data.drafts; const i = list.findIndex((x) => x.id === id); const d = list[i];
        const copy = Object.assign({}, d, { id: d.id + '-c' + Date.now(), name: d.name + ' (Copy)', date: 'Today', by: 'L. Sanchez', status: d.status === 'Generating' ? 'Generating' : 'Drafting', progress: d.status === 'Generating' ? d.progress : 'Not edited yet', editedSince: false });
        list.splice(i + 1, 0, copy); this.set({ menu: null }); GW.toast('Duplicated as “' + copy.name + '”.');
      },
      exportDocx(e, el, id) {
        const d = GW.data.drafts.find((x) => x.id === id); if (d.status === 'Generating') return;
        Object.assign(d, { status: 'Exported', progress: 'Exported today', editedSince: false, date: 'Today' });
        this.set({ menu: null }); GW.toast('Exporting “' + d.name + '” as .docx. It’s now marked Exported.', { kind: 'info' });
      },
      remove(e, el, id) {
        const d = GW.data.drafts.find((x) => x.id === id); this.set({ menu: null });
        GW.confirm('Delete draft?', '“' + d.name + '” will be permanently deleted. Exported Word files aren’t affected.', 'Delete', () => { GW.data.drafts = GW.data.drafts.filter((x) => x.id !== id); GW.toast('Deleted “' + d.name + '”.'); });
      }
    },
    render(s) {
      const q = s.query.toLowerCase().trim();
      const all = GW.data.drafts;
      const rows = all.filter((d) => (s.filter === 'All' || d.status === s.filter) && (!q || (d.name + ' ' + d.template + ' ' + d.meta).toLowerCase().indexOf(q) !== -1));
      return html`
        <div class="crumbs">Scientific Affairs › Grant Writer › Drafts</div>
        <section class="card">
          <div class="card__head">
            <div><h2 class="card__title">Drafts (${all.length})</h2><p class="card__sub">Grant drafts generated from a template, your core concept and the grant library. Review happens outside this tool; export when the draft is ready.</p></div>
            <a class="btn btn--primary" href="#/drafts/new">${icon('plus', 16)}New Draft</a>
          </div>
          <div class="row wrap" style="gap:12px 20px;padding:0 32px 16px">
            <label class="topbar__search" style="flex:0 1 300px;min-width:200px">${icon('search', 16)}<span class="sr-only">Search drafts</span><input type="search" placeholder="Search drafts" value="${s.query}" ${on('input', 'DraftsDirectory.query')}></label>
            <span class="grow"></span>
            <div class="seg" role="group" aria-label="Filter by status">${['All', 'Generating', 'Drafting', 'Exported'].map((f) => html`<button class="seg__btn" aria-pressed="${GW.tf(s.filter === f)}" ${on('click', 'DraftsDirectory.filter', f)}>${f}</button>`)}</div>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Draft</th><th>Template</th><th>Status</th><th aria-sort="descending">Last Edited ${icon('arrowDown', 12)}</th><th><span class="sr-only">Actions</span></th></tr></thead>
              <tbody>${rows.map((d, i) => {
                const gen = d.status === 'Generating';
                return html`<tr data-key="${d.id}" class="${d.fresh ? 'is-highlight' : ''}">
                  <td style="width:34%"><a class="row-title" href="#/drafts/${d.editor ? d.id : 'd0'}/edit">${d.name}</a><div class="faint" style="font-size:12px">${d.meta}</div></td>
                  <td>${d.template}</td>
                  <td><span class="status" style="color:${COLOR[d.status]}">${gen ? icon('spinner', 12, 'spin') : html`<span class="status__dot"></span>`}${d.status}</span><div class="faint" style="font-size:12px">${d.progress}${d.editedSince ? ' · edited since' : ''}</div></td>
                  <td style="white-space:nowrap">${d.date}<div class="faint" style="font-size:12px">${d.by}</div></td>
                  <td class="actions">
                    <button class="icon-btn" aria-label="More actions for ${d.name}" aria-haspopup="menu" aria-expanded="${GW.tf(s.menu === d.id)}" ${on('click', 'DraftsDirectory.toggleMenu', d.id)}>${icon('kebab')}</button>
                    ${s.menu === d.id ? html`<div class="menu ${rows.length > 3 && i >= rows.length - 2 ? 'up' : ''}" role="menu">
                      <button class="menu__item" role="menuitem" ${on('click', 'DraftsDirectory.open', 'd0')}>${icon('pencil')}Open in editor</button>
                      <button class="menu__item" role="menuitem" ${on('click', 'DraftsDirectory.duplicate', d.id)}>${icon('copy')}Duplicate</button>
                      <button class="menu__item" role="menuitem" ${attr('disabled', gen)} ${on('click', 'DraftsDirectory.exportDocx', d.id)}>${icon('download')}Export to .docx</button>
                      <div class="menu__divider"></div>
                      <button class="menu__item menu__item--danger" role="menuitem" ${on('click', 'DraftsDirectory.remove', d.id)}>${icon('trash')}Delete</button>
                    </div>` : ''}
                  </td></tr>`;
              })}</tbody>
            </table>
            ${rows.length ? '' : html`<div class="empty">No drafts match.</div>`}
          </div>
          <div class="pager"><span>1–${rows.length} of ${rows.length}</span></div>
        </section>
        ${s.menu ? html`<button class="click-away" tabindex="-1" aria-label="Close menu" ${on('click', 'DraftsDirectory.closeMenu')}></button>` : ''}`;
    }
  });
})();
