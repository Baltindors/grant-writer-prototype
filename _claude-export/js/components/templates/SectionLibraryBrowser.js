/*
 * SectionLibraryBrowser — right-pane browser of headings extracted from ingested grants (add / add subsection / replace).
 * Vue: components/templates/SectionLibraryBrowser.vue — props: mode ('add'|'sub'|'replace'), parent, templateTa, templateDisease, existingTitles; emits pick(entry), close.
 * API: GET /api/grant-writer/section-library?ta=&disease=&level=&q=
 */
(function () {
  const { html, icon, on } = GW;
  const LVL = { 1: 'lvl-1', 2: 'lvl-2', 3: 'lvl-3' };
  GW.SectionLibraryBrowser = function (b) {
    // b: { browse, parent, forcedLevel, ta, disease, libQ, libLevel, libAll, existing:[lowercased titles], canClose, activeTitle }
    const filterOn = !b.libAll && !!b.ta && b.ta !== 'General (all TAs)';
    const q = (b.libQ || '').toLowerCase().trim();
    const LIB = GW.data.sectionLibrary;
    const list = LIB.filter((e) => {
      if (filterOn) {
        if (e.tas !== 'all' && e.tas.indexOf(b.ta) === -1) return false;
        if (b.disease && e.dis && e.dis.indexOf(b.disease) === -1) return false;
      }
      if (b.libLevel !== 'All' && 'H' + e.level !== b.libLevel) return false;
      return !q || e.title.toLowerCase().indexOf(q) !== -1;
    }).sort((x, y) => (x.level - y.level) || ((y.tas !== 'all') - (x.tas !== 'all')) || (y.count - x.count));
    const chips = filterOn ? [b.ta].concat(b.disease ? [b.disease] : []) : [];
    const mode = b.browse.mode;
    const title = mode === 'replace' ? 'Replace “' + b.activeTitle + '”' : (mode === 'sub' && b.parent ? 'Add a subsection under “' + b.parent.title + '”' : 'Add a section');
    const sub = mode === 'replace' ? 'Choose the library section this one should use. Its rule and settings are kept.'
      : (mode === 'sub' && b.parent ? 'It will be added as H' + b.forcedLevel + ' at the end of “' + b.parent.title + '”.' : 'Pick a heading extracted from past grants. It’s added at the end of the outline with its usual rule, which you can change.');
    return html`
      <div class="pane-head">
        <div class="grow">
          <div class="eyebrow">Section library</div>
          <h3 class="pane-title">${title}</h3>
          <div class="muted" style="font-size:12.5px;margin-top:2px">${sub}</div>
        </div>
        ${b.canClose ? html`<button class="icon-btn" aria-label="Close section library" ${on('click', 'TemplateBuilder.closeBrowse')}>${icon('close')}</button>` : ''}
      </div>
      <div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px;flex:1;min-height:0">
        <label class="topbar__search" style="flex:none;max-width:none">${icon('search', 16)}<span class="sr-only">Search the section library</span><input id="lib-q" type="search" value="${b.libQ}" placeholder="Search sections from past grants, e.g. Needs Assessment" ${on('input', 'TemplateBuilder.libQuery')}></label>
        <div class="row wrap" style="gap:8px">
          ${filterOn ? html`<span class="faint" style="font-size:12px">Filtered by template:</span>${chips.map((c) => html`<span class="chip chip--primary">${c}</span>`)}` : html`<span class="faint" style="font-size:12px">${!b.ta ? 'Choose a therapeutic area above to filter the library.' : (b.ta === 'General (all TAs)' ? 'General template · showing sections from all areas.' : 'Showing sections from all therapeutic areas.')}</span>`}
          ${b.ta && b.ta !== 'General (all TAs)' ? html`<button class="btn btn--text btn--xs" ${on('click', 'TemplateBuilder.toggleLibAll')}>${b.libAll ? 'Filter by template' : 'Show all areas'}</button>` : ''}
          <span class="grow"></span>
          <div class="seg" role="group" aria-label="Heading level">${['All', 'H1', 'H2', 'H3'].map((l) => html`<button class="seg__btn" aria-pressed="${GW.tf(b.libLevel === l)}" ${on('click', 'TemplateBuilder.libLevel', l)}>${l}</button>`)}</div>
        </div>
        <div class="faint" style="font-size:12px">${list.length} of ${LIB.length} library sections${filterOn ? ' match ' + chips.join(' · ') : ''} · extracted from 58 ingested grants</div>
        <ul class="lib-list">
          ${list.map((e) => {
            const inTpl = mode !== 'replace' && b.existing.indexOf(e.title.toLowerCase()) !== -1;
            const L = b.forcedLevel || e.level;
            return html`<li><button class="lib-row" ${GW.attr('aria-disabled', inTpl)} ${inTpl ? '' : on('click', 'TemplateBuilder.pickLib', e.title)}>
              <span class="lvl-tag ${LVL[L]}">H${L}</span>
              <span class="grow" style="display:flex;flex-direction:column;gap:2px;text-align:left">
                <span style="font:500 13.5px/19px var(--gw-font)">${e.title}</span>
                <span class="row wrap faint" style="gap:4px 8px;font-size:11.5px"><span>Found in ${e.count} grants</span><span>·</span><span>Usually ${GW.data.rules[e.rule].label}</span>
                  <span class="chip ${e.tas === 'all' ? '' : 'chip--primary'}" style="height:18px;line-height:18px;font-size:10.5px">${e.tas === 'all' ? 'All areas' : (e.dis ? e.dis.join(' · ') : e.tas.join(' · '))}</span></span>
              </span>
              ${inTpl ? html`<span class="faint" style="font-size:12px">In template</span>` : html`<span class="lib-row__action">${icon('plus', 14)}${mode === 'replace' ? 'Use' : 'Add'}</span>`}
            </button></li>`;
          })}
          ${list.length ? '' : html`<li class="empty" style="padding:24px">No library sections match. Try another search or show sections from all areas.</li>`}
        </ul>
        <div class="note-info" style="font-size:12px">${icon('info', 16)}<span>Can’t find a section? The library grows automatically: headings from every grant ingested in the <a href="#/library">Library</a> are added here.</span></div>
      </div>`;
  };
})();
