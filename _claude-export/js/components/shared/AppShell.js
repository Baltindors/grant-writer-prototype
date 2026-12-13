/* AppShell — Admin 3 chrome (sidebar, top bar) + Grant Writer title and tab bar.  Vue: layouts/AdminLayout.vue + GrantWriterTabs.vue */
(function () {
  const { html, icon } = GW;
  const NAV = [['program', 'Program Management'], ['chart', 'Marketing'], ['grid', 'Outcomes']];
  const NAV2 = [['report', 'Reporting'], ['tools', 'Tools'], ['users', 'User Manager']];
  const navItem = (n) => html`<button class="sidebar__item" type="button">${icon(n[0])}<span>${n[1]}</span>${icon('chevronDown', 14)}</button>`;

  GW.component('AppShell', {
    render(s, p) {
      const tab = (key, label, href) => html`<a href="${href}" ${GW.raw(p.tab === key ? 'aria-current="page"' : '')}>${label}</a>`;
      return html`
        <div class="app">
          <nav class="sidebar" aria-label="Main">
            <div class="sidebar__brand"><span>PRIME <b>ADMIN</b></span><button class="icon-btn icon-btn--sm" style="color:#fff" aria-label="Collapse sidebar" type="button">${icon('chevronLeft', 16)}</button></div>
            <div style="margin-top:8px">
              ${NAV.map(navItem)}
              <button class="sidebar__item" type="button" aria-expanded="true">${icon('flask')}<span>Scientific Affairs</span>${icon('chevronUp', 14)}</button>
              <a class="sidebar__sub" href="#/drafts" aria-current="page">Grant Writer</a>
              ${NAV2.map(navItem)}
            </div>
          </nav>
          <div class="main">
            <header class="topbar">
              <label class="topbar__search"><span class="sr-only">Search</span><input type="search" placeholder="Search for [Grant]">${icon('search', 18)}</label>
              <button class="btn btn--primary" type="button">${icon('plus', 14)}Create</button>
              <div class="grow"></div>
              <button class="icon-btn" style="color:var(--gw-primary)" aria-label="Notifications" type="button">${icon('bell', 22)}</button>
              <div class="avatar" role="img" aria-label="Signed in as LS">LS</div>
            </header>
            <h1 class="page-title">Grant Writer</h1>
            <nav class="tabs" aria-label="Grant Writer">
              ${tab('drafts', 'Drafts', '#/drafts')}${tab('library', 'Library', '#/library')}${tab('templates', 'Templates', '#/templates')}
            </nav>
            ${p.body}
          </div>
        </div>`;
    }
  });
})();
