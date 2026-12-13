/*
 * app.js — routes + root render.  Vue: router/grantWriter.ts + App.vue
 *   /scientific-affairs/grant-writer/drafts              DraftsView
 *   /scientific-affairs/grant-writer/drafts/new          DraftWizardView
 *   /scientific-affairs/grant-writer/drafts/:id/edit     DraftEditorView
 *   /scientific-affairs/grant-writer/library             LibraryView
 *   /scientific-affairs/grant-writer/templates           TemplatesView
 *   /scientific-affairs/grant-writer/templates/new       TemplateBuilderView (mode=new)
 *   /scientific-affairs/grant-writer/templates/:id       TemplateBuilderView
 */
(function () {
  const TAB = { DraftsDirectory: 'drafts', DraftWizard: 'drafts', DraftEditor: 'drafts', GrantLibrary: 'library', TemplateDirectory: 'templates', TemplateBuilder: 'templates' };

  GW.route(/^#\/drafts$/, 'DraftsDirectory');
  GW.route(/^#\/drafts\/new$/, 'DraftWizard', (r) => GW.get('DraftWizard').actions.enter(null, null, r.query));
  GW.route(/^#\/drafts\/([^/]+)\/edit$/, 'DraftEditor', (r) => GW.get('DraftEditor').actions.enter(null, null, r.query));
  GW.route(/^#\/library$/, 'GrantLibrary');
  GW.route(/^#\/templates$/, 'TemplateDirectory');
  GW.route(/^#\/templates\/new$/, 'TemplateBuilder', (r) => GW.get('TemplateBuilder').actions.enter(null, null, { id: 'new', query: r.query }));
  GW.route(/^#\/templates\/([^/]+)$/, 'TemplateBuilder', (r) => GW.get('TemplateBuilder').actions.enter(null, null, { id: r.params[0], query: r.query }));

  GW.mount(document.getElementById('app'), (route) => GW.html`
    ${GW.view('AppShell', { tab: TAB[route.view], body: GW.view(route.view, { params: route.params, query: route.query }) })}
    ${GW.view('Toast')}
    ${GW.view('ConfirmDialog')}
    ${GW.view('ScreenPicker')}`);
})();
