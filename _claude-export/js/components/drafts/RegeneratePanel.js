/*
 * RegeneratePanel — right side panel to regenerate one AI section with new instructions; current text kept until "Replace section".
 * Vue: components/editor/RegenerateSectionPanel.vue (v-navigation-drawer location="right" temporary width=520)
 * API: POST /api/grant-writer/drafts/{id}/sections/{sectionId}/regenerate { instructions } -> { text }  (streamed if possible)
 * Owning component implements: closeRegen, rgPrompt, rgChip, runRegen, replaceRegen.
 */
(function () {
  const { html, icon, on, attr } = GW;
  const CHIPS = ['Shorter', 'More evidence & citations', 'More persuasive', 'Simplify language', 'Emphasize patient impact'];
  GW.RegeneratePanel = function (c) {
    // c: { title, current, prompt, busy, result, sourceTags }
    return html`
      <button class="drawer-scrim" tabindex="-1" aria-label="Close" ${on('click', 'DraftEditor.closeRegen')}></button>
      <aside class="drawer drawer--sm" role="dialog" aria-modal="true" aria-labelledby="rg-title">
        <div class="drawer__head">
          <div class="grow"><div class="eyebrow">Regenerate section</div><h2 id="rg-title" style="font:500 18px/24px var(--gw-font);margin-top:2px">${c.title}</h2></div>
          <button class="icon-btn" aria-label="Close" ${on('click', 'DraftEditor.closeRegen')}>${icon('close')}</button>
        </div>
        <div class="drawer__body" style="padding:18px 24px;display:flex;flex-direction:column;gap:16px">
          <div><div class="eyebrow" style="margin-bottom:6px">Current text</div><div class="rg-current">${c.current}</div></div>
          <div class="field">
            <label class="field__label" for="rg-prompt">New instructions for the AI</label>
            <textarea id="rg-prompt" class="outlined-textarea" rows="5" placeholder="e.g., Lead with the safety gap around HBV-inactive regimens and keep it under 250 words." ${on('input', 'DraftEditor.rgPrompt')}>${c.prompt}</textarea>
            <div class="row wrap" style="gap:6px;margin-top:6px">${CHIPS.map((x) => html`<button class="chip chip--outline" style="cursor:pointer" ${on('click', 'DraftEditor.rgChip', x)}>${icon('plus', 11)}${x}</button>`)}</div>
          </div>
          <div class="note-info">${icon('info', 16)}<span>Uses the template’s source tags for this section (${c.sourceTags}) plus your core concept. Your current text is kept until you choose to replace it.</span></div>
          ${c.busy ? html`<div class="busy-line">${icon('spinner', 14, 'spin')}Drafting a new version from the library…</div>` : ''}
          ${c.result && !c.busy ? html`<div class="rg-result"><div class="eyebrow" style="color:var(--gw-primary-700);margin-bottom:6px">${icon('sparkle', 12)} New version</div><div>${c.result}</div></div>` : ''}
        </div>
        <div class="drawer__foot" style="justify-content:flex-end">
          <button class="btn btn--text" ${on('click', 'DraftEditor.closeRegen')}>Cancel</button>
          ${c.result && !c.busy ? html`<button class="btn btn--outlined" ${on('click', 'DraftEditor.runRegen')}>Try again</button><button class="btn btn--primary" ${on('click', 'DraftEditor.replaceRegen')}>Replace section</button>`
            : html`<button class="btn btn--primary" ${attr('disabled', c.busy)} ${on('click', 'DraftEditor.runRegen')}>${icon('sparkle', 14)}Generate new version</button>`}
        </div>
      </aside>`;
  };
})();
