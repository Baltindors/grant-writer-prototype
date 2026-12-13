/*
 * ProgramComponentsTable — generated table: one row per wizard component; text editable, row count fixed.
 * Vue: components/editor/ProgramComponentsTable.vue (TipTap NodeView or a standalone block outside TipTap)
 * Data: draft.program_components = { rows:[{ component_id, title, bullets(html), dates, est_learners }], audience_primary, audience_secondary, total_budget }
 * Export: rendered as a Word table (header row #1147A1, white text) by the .docx exporter.
 * Owning component implements: learners(input, rowId), budget(input).
 */
(function () {
  const { html, icon, on } = GW;
  GW.ProgramComponentsTable = function (t) {
    // t: { rows, learners:{id:value}, budget, primary, secondary }
    const val = (r) => (t.learners[r.id] !== undefined ? t.learners[r.id] : r.learners);
    const total = t.rows.reduce((sum, r) => { const n = parseInt(String(val(r)).replace(/[^0-9]/g, ''), 10); return sum + (isNaN(n) ? 0 : n); }, 0).toLocaleString('en-US');
    const bullets = (r) => '<p style="margin:0 0 4px;font-weight:700">' + GW.esc(r.title) + '</p><ul style="margin:0;padding-left:20px">' + r.bullets.map((b) => '<li>' + GW.esc(b.t) + (b.subs ? '<ul style="list-style:circle;padding-left:20px">' + b.subs.map((x) => '<li><strong>' + GW.esc(x.h) + '</strong> ' + GW.esc(x.t) + '</li>').join('') + '</ul>' : '') + '</li>').join('') + '</ul>';
    return html`
      <div class="pc" role="group" aria-label="Program Components table">
        <div class="pc__banner" contenteditable="false">
          ${icon('sparkle', 16)}
          <span class="grow"><strong style="font-weight:500;color:var(--gw-ink)">${t.rows.length} rows generated</strong> from the Executive Summary and your Step 3 selections. Edit any text, dates, learners, audience or budget. <span class="muted">Rows can’t be added or removed here.</span></span>
          <a class="btn btn--outlined btn--sm" href="#/drafts/new?step=3">${icon('menuMore', 13)}Change components in wizard</a>
        </div>
        <div class="pc__table">
          <div class="pc__row pc__row--head" contenteditable="false"><span>Program Components</span><span>Anticipated Dates</span><span style="text-align:right">Est. Learners</span></div>
          ${t.rows.map((r, k) => html`<div class="pc__row" data-key="${r.id}">
            <div class="pc__cell">
              <div class="row wrap" contenteditable="false" style="gap:6px 8px;margin-bottom:4px">
                <span class="chip" style="height:18px;line-height:18px;font-size:10.5px;padding:0 6px" title="Row fixed by the wizard">${icon('lock', 9)}Row ${k + 1}</span>
                <span class="eyebrow" style="font-size:10.5px">${r.type}</span><span style="font-size:11px;color:var(--gw-primary)">· ${r.src}</span>
              </div>
              <div class="pc__text" contenteditable="true" role="textbox" aria-label="${r.title} component text" data-keep="pc-${r.id}">${GW.keep('pc-' + r.id, GW.raw(bullets(r)))}</div>
            </div>
            <div class="pc__cell pc__cell--mid"><div contenteditable="true" role="textbox" aria-label="Anticipated dates for ${r.title}" data-keep="pcd-${r.id}" style="width:100%;text-align:center">${GW.keep('pcd-' + r.id, r.dates)}</div></div>
            <div class="pc__cell pc__cell--mid"><input class="pc__num" inputmode="numeric" value="${val(r)}" placeholder="—" aria-label="Estimated learners for ${r.title}" ${on('input', 'DraftEditor.learners', r.id)}></div>
          </div>`)}
          <div class="pc__foot">
            <div class="pc__kv"><span contenteditable="false">Primary Target Audience</span><div contenteditable="true" role="textbox" aria-label="Primary target audience" data-keep="pc-aud1">${GW.keep('pc-aud1', t.primary)}</div></div>
            <div class="pc__kv"><span contenteditable="false">Secondary Target Audience</span><div contenteditable="true" role="textbox" aria-label="Secondary target audience" data-keep="pc-aud2">${GW.keep('pc-aud2', t.secondary)}</div></div>
            <div class="row wrap" contenteditable="false" style="gap:10px 28px;padding:10px 14px">
              <span class="muted">${t.rows.length} components</span>
              <span class="muted">Total est. learners <strong style="color:var(--gw-ink);font-weight:600">${total}</strong> <span class="faint">(sum of rows)</span></span>
              <label class="row" style="margin-left:auto;gap:8px;font-weight:600">Total Budget <input class="outlined-input" style="width:120px;height:32px;text-align:right;font-weight:600" value="${t.budget}" ${on('input', 'DraftEditor.budget')}></label>
            </div>
          </div>
        </div>
        <p class="faint" contenteditable="false" style="font-size:12px;margin-top:8px">Exports to Word as a formatted table. To add or remove a component, change it in the wizard — matching rows are regenerated and your edits to other rows are kept.</p>
      </div>`;
  };
})();
