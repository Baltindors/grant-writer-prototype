# Grant Writer prototype (HTML / CSS / JS)

A clickable prototype of **Scientific Affairs › Grant Writer** for PRIME Admin 3. It covers all three flows:

1. **Library:** upload a historical grant (2-step dialog with AI scan and metadata tags), background ingestion, and the Review sections drawer.
2. **Templates:** template directory and Template Builder (section outline, Section Library browser, AI Draft / Use Latest / Use Specific / Leave Blank rules).
3. **Drafts:** drafts directory, 4-step drafting wizard with AI component picks, generation progress, and the Web Assemble editor (AI Assist, Regenerate, Insert blocks, Image Library, Program Components table).

## Run it

Open `index.html` in Chrome or Edge. There is no build and no server.

- Use the blue **Screens** button (bottom-left) to jump to any design state.
- Mock data lives in `js/data/`. All AI behaviour is simulated.
- State is in memory only, so refreshing the page resets everything.

## Structure

```
index.html
css/   tokens.css (design tokens) · components.css (Vuetify-like primitives) · layout.css (app shell) · views.css (screen styles)
js/core/  gw.js (tiny Vue stand-in: templates, DOM morph, components, router) · icons.js
js/data/  taxonomy, library, templates, drafts, editor (mock API responses)
js/components/  shared/ · library/ · templates/ · drafts/ · dev/ScreenPicker.js (prototype-only)
IMPLEMENTATION.md  → how to build this in Vue 3 + Vuetify 3 + Pinia + Tailwind (Admin 3)
```

Each component file starts with a comment naming the Vue file(s), store and API endpoint it maps to.
