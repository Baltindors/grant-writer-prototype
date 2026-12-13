/*
 * EditorBlocks — custom structured blocks inside a draft section: Target Callout, Faculty Quote, Image; plus image thumbnails.
 * Vue/TipTap: implement each as a TipTap Node extension with a Vue NodeView:
 *   TargetCalloutNode.vue, FacultyQuoteNode.vue, GrantImageNode.vue  + BlockToolbar.vue (label, Ask AI, delete) + AskAiPopover.vue
 * Actions live in DraftEditor: focusBlock, askBlock, closeBlockAi, blockChip, blockPrompt, runBlockAi, trashBlock, quoteImg.
 */
(function () {
  const { html, icon, on, attr } = GW;

  /** Placeholder artwork for library images (real images come from S3 signed URLs). */
  GW.imageThumb = function (kind) {
    const A = {
      timeline: '<rect x="10" y="44" width="140" height="4" rx="2" fill="#90CAF9"/><circle cx="25" cy="46" r="8" fill="#1976D2"/><circle cx="62" cy="46" r="8" fill="#1976D2"/><circle cx="99" cy="46" r="8" fill="#64B5F6"/><circle cx="136" cy="46" r="8" fill="#BBDEFB"/><rect x="14" y="62" width="24" height="5" rx="2" fill="#BDBDBD"/><rect x="51" y="62" width="24" height="5" rx="2" fill="#BDBDBD"/><rect x="88" y="62" width="24" height="5" rx="2" fill="#BDBDBD"/><rect x="125" y="62" width="24" height="5" rx="2" fill="#BDBDBD"/>',
      bar: '<rect x="20" y="40" width="16" height="36" fill="#90CAF9"/><rect x="40" y="22" width="16" height="54" fill="#1976D2"/><rect x="72" y="46" width="16" height="30" fill="#90CAF9"/><rect x="92" y="28" width="16" height="48" fill="#1976D2"/><rect x="124" y="52" width="16" height="24" fill="#90CAF9"/><rect x="144" y="34" width="16" height="42" fill="#1976D2"/><rect x="14" y="76" width="150" height="2" fill="#9E9E9E"/>',
      map: '<path d="M18 40c10-14 30-16 42-8s10 22-4 26-30 2-38-18z" fill="#BBDEFB"/><path d="M86 30c14-10 40-10 54 2s4 26-14 28-46-10-40-30z" fill="#BBDEFB"/><circle cx="38" cy="40" r="4" fill="#1976D2"/><circle cx="50" cy="48" r="4" fill="#1976D2"/><circle cx="104" cy="36" r="4" fill="#1976D2"/><circle cx="116" cy="42" r="4" fill="#1976D2"/>',
      cycle: '<circle cx="90" cy="46" r="28" fill="none" stroke="#90CAF9" stroke-width="6"/><circle cx="90" cy="18" r="9" fill="#1976D2"/><circle cx="118" cy="46" r="9" fill="#1976D2"/><circle cx="90" cy="74" r="9" fill="#1976D2"/><circle cx="62" cy="46" r="9" fill="#1976D2"/>',
      donut: '<circle cx="90" cy="46" r="28" fill="none" stroke="#1976D2" stroke-width="14" stroke-dasharray="90 200"/><circle cx="90" cy="46" r="28" fill="none" stroke="#90CAF9" stroke-width="14" stroke-dasharray="60 200" stroke-dashoffset="-90"/><circle cx="90" cy="46" r="28" fill="none" stroke="#E0E0E0" stroke-width="14" stroke-dasharray="26 200" stroke-dashoffset="-150"/>',
      screen: '<rect x="30" y="12" width="120" height="70" rx="4" fill="#fff" stroke="#BDBDBD"/><rect x="30" y="12" width="120" height="12" rx="4" fill="#1147A1"/><rect x="40" y="32" width="30" height="20" rx="2" fill="#BBDEFB"/><rect x="75" y="32" width="30" height="20" rx="2" fill="#BBDEFB"/><rect x="110" y="32" width="30" height="20" rx="2" fill="#BBDEFB"/><rect x="40" y="58" width="100" height="5" rx="2" fill="#E0E0E0"/>',
      panel: '<rect x="20" y="58" width="140" height="10" fill="#8D6E63"/><circle cx="52" cy="34" r="10" fill="#A1887F"/><rect x="42" y="44" width="20" height="16" rx="4" fill="#5C6BC0"/><circle cx="90" cy="32" r="10" fill="#BCAAA4"/><rect x="80" y="42" width="20" height="18" rx="4" fill="#26A69A"/><circle cx="128" cy="34" r="10" fill="#8D6E63"/><rect x="118" y="44" width="20" height="16" rx="4" fill="#EF5350"/>',
      logos: '<rect x="18" y="18" width="40" height="22" rx="3" fill="#E3F2FD"/><rect x="70" y="18" width="40" height="22" rx="3" fill="#E8F5E9"/><rect x="122" y="18" width="40" height="22" rx="3" fill="#FFF3E0"/><rect x="18" y="52" width="40" height="22" rx="3" fill="#F3E5F5"/><rect x="70" y="52" width="40" height="22" rx="3" fill="#E0F7FA"/><rect x="122" y="52" width="40" height="22" rx="3" fill="#FBE9E7"/>'
    };
    return GW.raw('<svg viewBox="0 0 180 92" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect width="180" height="92" fill="#FAFAFA"/>' + (A[kind] || '') + '</svg>');
  };

  const LABEL = { callout: 'Target Callout', quote: 'Faculty Quote', image: 'Image' };
  const CHIPS = { callout: ['Shorten', 'Make more persuasive', 'Summarize this section'], image: ['Suggest caption & alt text'], quote: ['Find a quote in the library'] };
  const NOTE = { callout: 'Rewrite or generate this callout from the section text and your core concept.', image: 'Write a caption and alt text from the image’s library metadata and this section’s content.', quote: 'AI won’t reword a faculty member’s quote. It can find a relevant quote in the grant library for you to confirm.' };

  /** b: block, secKey, ui: { focused, aiOpen, aiPrompt, busy } */
  GW.EditorBlock = function (b, secKey, ui) {
    const arg = { sec: secKey, id: b.id };
    const canRun = b.type === 'callout' ? !!(ui.aiPrompt || '').trim() : true;
    let body = '';
    if (b.type === 'callout') {
      body = html`<div class="callout">${icon('target', 22)}<div class="callout__text" contenteditable="true" data-keep="${b.id}-${b.rev}" data-ph="Write the key message to highlight…">${GW.keep(b.id + '-' + b.rev, b.text)}</div></div>`;
    } else if (b.type === 'quote') {
      body = html`<div class="fquote">
        <label class="fquote__img" contenteditable="false" title="${b.img ? 'Change' : 'Upload'} headshot">
          ${b.img ? html`<img src="${b.img}" alt="Headshot of ${(b.attr || '').replace(/^[–-]\s*/, '').split(',')[0]}">` : icon('users', 28)}
          <span class="fquote__img-label">${b.img ? 'Change' : 'Upload'}</span>
          <input type="file" accept="image/*" class="file-input" ${on('change', 'DraftEditor.quoteImg', arg)}>
        </label>
        <div class="grow"><div class="fquote__text" contenteditable="true" data-keep="${b.id}-q-${b.rev}" data-ph="Faculty quote…">${GW.keep(b.id + '-q-' + b.rev, b.text)}</div>
          <div class="fquote__attr" contenteditable="true" data-keep="${b.id}-a-${b.rev}" data-ph="– Name, Institution">${GW.keep(b.id + '-a-' + b.rev, b.attr)}</div></div>
      </div>`;
    } else {
      const it = b.item || {};
      body = html`<figure class="gimg"><div class="gimg__frame" contenteditable="false">${it.src ? html`<img src="${it.src}" alt="${b.alt}">` : GW.imageThumb(it.kind)}</div>
        <figcaption contenteditable="true" data-keep="${b.id}-c-${b.rev}" data-ph="Add a caption…">${GW.keep(b.id + '-c-' + b.rev, b.caption || '')}</figcaption>
        <div class="faint" contenteditable="false" style="font-size:11.5px">Alt text: ${b.alt}</div></figure>`;
    }
    return html`
      <div class="cblock ${ui.focused || ui.aiOpen || ui.busy ? 'is-on' : ''}" data-key="${b.id}" ${on('focusin', 'DraftEditor.focusBlock', arg)} ${on('click', 'DraftEditor.focusBlock', arg)}>
        <div class="cblock__bar" contenteditable="false">
          <span class="cblock__label">${LABEL[b.type]}</span><span class="grow"></span>
          <button class="btn btn--text btn--xs" aria-expanded="${GW.tf(ui.aiOpen)}" ${on('click', 'DraftEditor.askBlock', arg)}>${icon('sparkle', 13)}Ask AI</button>
          <button class="icon-btn icon-btn--sm" title="Delete block" aria-label="Delete ${LABEL[b.type]}" ${on('click', 'DraftEditor.trashBlock', arg)}>${icon('trash', 15)}</button>
        </div>
        ${ui.aiOpen ? html`<div class="ask-pop" contenteditable="false" role="dialog" aria-label="Ask AI">
          <div style="font-weight:500;margin-bottom:4px">Ask AI · ${LABEL[b.type]}</div>
          <p class="muted" style="font-size:12px;margin-bottom:8px">${NOTE[b.type]}</p>
          <div class="row wrap" style="gap:6px">${CHIPS[b.type].map((c) => html`<button class="chip ${ui.aiPrompt === c ? 'chip--primary' : 'chip--outline'}" style="cursor:pointer" aria-pressed="${GW.tf(ui.aiPrompt === c)}" ${on('click', 'DraftEditor.blockChip', c)}>${c}</button>`)}</div>
          ${b.type === 'callout' ? html`<input class="outlined-input" style="margin-top:8px" placeholder="Or describe the change you want…" value="${ui.aiPrompt}" ${on('input', 'DraftEditor.blockPrompt')}>` : ''}
          <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn btn--text btn--sm" ${on('click', 'DraftEditor.closeBlockAi')}>Cancel</button><button class="btn btn--primary btn--sm" ${attr('disabled', !canRun)} ${on('click', 'DraftEditor.runBlockAi', arg)}>${b.type === 'callout' ? 'Generate' : (b.type === 'image' ? 'Suggest' : 'Find quote')}</button></div>
        </div>` : ''}
        ${ui.busy ? html`<div class="busy-line" contenteditable="false">${icon('spinner', 14, 'spin')}${b.type === 'callout' ? 'Rewriting callout…' : (b.type === 'image' ? 'Writing caption and alt text…' : 'Searching the grant library…')}</div>` : ''}
        ${body}
      </div>`;
  };
})();
