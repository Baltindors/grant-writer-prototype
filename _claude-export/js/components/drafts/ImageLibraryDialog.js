/*
 * ImageLibraryDialog — Insert › Image: semantic search over AI metadata, upload with AI-generated description/alt text.
 * Vue: components/editor/ImageLibraryDialog.vue (v-dialog max-width=1040)
 * API: GET /api/grant-writer/images?q= (ES semantic search on description/section/alt/tags) ; POST /api/grant-writer/images (upload → async AI metadata)
 * Owning component implements: closeImages, imgQuery, imgPick, imgInsert, imgDblInsert, imgUpload.
 */
(function () {
  const { html, icon, on, attr } = GW;
  GW.ImageLibraryDialog = function (c) {
    // c: { all, query, sel, target }
    const q = (c.query || '').toLowerCase().trim(); const words = q ? q.split(/\s+/) : [];
    const shown = c.all.filter((m) => { if (!words.length) return true; const hay = (m.file + ' ' + m.desc + ' ' + m.section + ' ' + m.alt + ' ' + (m.tags || '')).toLowerCase(); return words.every((w) => hay.indexOf(w) !== -1); });
    const selImg = c.all.find((m) => m.id === c.sel);
    return html`
      <div class="dialog-scrim">
        <div class="dialog dialog--lg" role="dialog" aria-modal="true" aria-labelledby="img-title">
          <div class="dialog__head">
            <div class="grow"><h2 id="img-title" class="dialog__title">Image Library</h2><p class="muted" style="margin-top:6px">Graphics from past grants. Search by what an image shows, not just its filename.</p></div>
            <button class="icon-btn" aria-label="Close" ${on('click', 'DraftEditor.closeImages')}>${icon('close')}</button>
          </div>
          <div class="row wrap" style="gap:12px;padding:4px 32px 12px">
            <label class="topbar__search grow" style="max-width:none">${icon('search', 16)}<span class="sr-only">Search images</span><input id="img-q" type="search" value="${c.query}" placeholder="Search by keywords, descriptions, or filename..." ${on('input', 'DraftEditor.imgQuery')}></label>
            <label class="btn btn--outlined" style="position:relative">${icon('upload', 16)}Upload from Computer<input type="file" accept="image/*" class="file-input" ${on('change', 'DraftEditor.imgUpload')}></label>
          </div>
          <div class="row wrap" style="justify-content:space-between;gap:8px;padding:0 32px 10px;font-size:12px"><span class="muted">${q ? shown.length + ' of ' + c.all.length + ' images match' : c.all.length + ' images · inserting into “' + c.target + '”'}</span><span class="faint">Hover an image to see the AI metadata used for search</span></div>
          <div class="img-grid">
            ${shown.map((m) => html`<button class="img-tile ${c.sel === m.id ? 'is-sel' : ''}" aria-pressed="${GW.tf(c.sel === m.id)}" data-key="${m.id}" ${on('click', 'DraftEditor.imgPick', m.id)} ${on('dblclick', 'DraftEditor.imgDblInsert', m.id)}>
              <span class="img-tile__art">${m.src ? html`<img src="${m.src}" alt="">` : GW.imageThumb(m.kind)}
                <span class="img-tile__meta ${m.pending ? 'is-on' : ''}"><span class="eyebrow" style="color:#90CAF9">${icon('sparkle', 11)} AI metadata</span><span><strong>Description:</strong> ${m.desc}</span><span><strong>Section:</strong> ${m.section}</span><span><strong>Alt-text:</strong> ${m.alt}</span></span>
                ${c.sel === m.id ? html`<span class="img-tile__check">${icon('check', 14)}</span>` : ''}
              </span>
              <span class="img-tile__foot"><span class="img-tile__file">${m.file}</span><span class="faint" style="font-size:11px">${m.section}</span></span>
            </button>`)}
            ${shown.length ? '' : html`<div class="empty" style="grid-column:1/-1">No images match “${c.query}”. Try describing what the image shows, or upload a new one.</div>`}
          </div>
          <div class="dialog__foot">
            <span class="dialog__status">${selImg ? 'Selected: ' + selImg.file : 'Select an image to insert. Double-click inserts right away.'}</span>
            <button class="btn btn--outlined" ${on('click', 'DraftEditor.closeImages')}>Cancel</button>
            <button class="btn btn--primary" ${attr('disabled', !selImg)} ${on('click', 'DraftEditor.imgInsert')}>Insert Image</button>
          </div>
        </div>
      </div>`;
  };
})();
