/*
 * SectionConfig — right-pane settings for the active template section.
 * Vue: components/templates/SectionConfigPane.vue with one child per rule:
 *   RuleAiDraft.vue, RuleUseLatest.vue, RuleUseSpecific.vue, RuleLeaveBlank.vue, plus PastGrantPreview.vue and RulePicker.vue (v-menu).
 * All writes go through the builder store (stores/templateBuilder.ts → patchActive()).
 */
(function () {
  const { html, icon, on, attr } = GW;
  const RULES = () => GW.data.rules;
  const VARS = ['{Therapeutic Area}', '{Disease State}', '{Program Format}', '{Supporters}'];

  function preview(c, label) {
    const g = c.chosen;
    if (!g) return '';
    const key = (c.sec.title || '').toLowerCase();
    const known = GW.data.pastGrantText[g.id] && GW.data.pastGrantText[g.id][key];
    const grid = key === 'ta conference presentations' ? (GW.data.taConferenceVariants[g.ta[0]] || GW.data.taConferenceVariants['General (all TAs)']) : (key === 'partners grid' ? g.partner : null);
    const foot = c.sec.rule === 'specific' ? 'Fixed text · newer grants won’t change it'
      : (c.matches.length > 1 ? (c.matches.length - 1) + ' older matching grants · the newest match is used each time a draft is generated' : 'Only matching grant so far · newer matches will replace it automatically');
    return html`
      <div class="preview-card">
        <div class="preview-card__head">
          <span class="chip chip--success" style="height:20px;line-height:20px">● Live preview</span>
          <span class="grow" style="font-size:12.5px">${label} <strong style="font-weight:500">${g.title}</strong></span>
          <span class="faint" style="font-size:12px">Ingested ${g.date}</span>
        </div>
        <div class="preview-card__body">
          <div class="eyebrow" style="margin-bottom:6px">Section: ${c.sec.title}</div>
          ${grid ? html`<div style="text-align:center"><div style="font:600 13px var(--gw-font);color:var(--gw-primary-700);margin-bottom:8px">${key === 'partners grid' ? 'Partners' : 'Leading the Industry in Peer-Reviewed Publications & Conference Presentations'}</div><div class="logo-grid">${grid.map((x) => html`<span>${x}</span>`)}</div></div>`
            : html`<p style="${known ? '' : 'font-style:italic;color:var(--gw-ink-3)'}">${known || '[The “' + c.sec.title + '” section from “' + g.title + '” appears here exactly as ingested.]'}</p>`}
        </div>
        <div class="preview-card__foot">${foot}</div>
      </div>`;
  }

  function ruleBody(c) {
    const s = c.sec;
    const tags = GW.TagFilterRows('TemplateBuilder', c.F, c.ta, c.disease);
    if (s.rule === 'ai') {
      const est = GW.estimatePassages(c.F);
      return html`
        <div class="rule-panel">
          <div class="eyebrow">AI draft settings</div>
          <div class="field">
            <label class="field__label" for="prompt">AI prompt instructions *</label>
            <textarea id="prompt" class="outlined-textarea" rows="7" maxlength="2000" placeholder="e.g., Summarize the needs assessment and state the learning objectives." ${on('input', 'TemplateBuilder.prompt')}>${s.prompt}</textarea>
            <div class="row" style="justify-content:space-between;gap:12px"><span class="field__help">Tell the AI what this section must accomplish. It drafts from grants in the library that match the tags below.</span><span class="field__help" style="white-space:nowrap">${s.prompt.length} / 2,000</span></div>
          </div>
          <div class="row wrap" style="gap:6px"><span class="faint" style="font-size:12px">Insert variable:</span>${VARS.map((v) => html`<button class="chip chip--outline" style="cursor:pointer;font-family:var(--gw-font-mono);font-size:11px" ${on('click', 'TemplateBuilder.insertVar', v)}>${v}</button>`)}</div>
          <fieldset class="tag-fieldset"><legend>Source material · tag filters</legend>
            <p class="muted" style="font-size:12px;margin-bottom:8px">The AI draws freely from library passages carrying any of these tags. Leave a row empty to allow any value.</p>
            ${tags}
            <div class="row" style="gap:6px;margin-top:10px;font-size:12px;color:var(--gw-primary-700)">${icon('sparkle', 14)}About ${est.passages} matching passages from ${est.grants} ingested grants</div>
          </fieldset>
        </div>`;
    }
    if (s.rule === 'latest') {
      return html`
        <div class="rule-panel">
          <div class="eyebrow">Use Latest settings</div>
          <p style="font-size:13px">This section copies the <strong style="font-weight:500">“${s.title}”</strong> section from the <strong style="font-weight:500">most recent past grant</strong> that matches these tags. Nothing to pick: the newest match is used each time a draft is generated.</p>
          <fieldset class="tag-fieldset"><legend>Match past grants by tag</legend>${tags}</fieldset>
          ${c.chosen ? preview(c, 'Previewing latest match:') : html`<div class="note-warn">${icon('warn', 16)}<span>No past grant has a “${s.title}” section with these tags. Remove a filter to widen the match.</span></div>`}
        </div>`;
    }
    if (s.rule === 'specific') {
      return html`
        <div class="rule-panel">
          <div class="eyebrow">Use Specific settings</div>
          <p style="font-size:13px">Pick the past grant whose <strong style="font-weight:500">“${s.title}”</strong> section should be used. That exact text is <strong style="font-weight:500">locked</strong> into every draft, even when newer grants are ingested.</p>
          <fieldset class="tag-fieldset"><legend>Match past grants by tag</legend>${tags}</fieldset>
          <div>
            <div class="row" style="justify-content:space-between;font-size:12px;margin-bottom:6px"><span>${c.matches.length} past grants have a “${s.title}” section with these tags</span><span class="faint">Newest first</span></div>
            <div class="grant-list" role="radiogroup" aria-label="Source grant">
              ${c.matches.map((g) => html`<label class="grant-opt ${s.grantId === g.id ? 'is-on' : ''}" data-key="${g.id}">
                <input type="radio" name="src-grant" ${attr('checked', s.grantId === g.id)} ${on('change', 'TemplateBuilder.pickGrant', g.id)}>
                <span class="grow" style="display:flex;flex-direction:column;gap:3px">
                  <span style="font:500 13px/18px var(--gw-font)">${g.title} <span class="faint" style="font-weight:400">· ${g.month}</span></span>
                  <span class="row wrap" style="gap:4px"><span class="status" style="font-size:11.5px;color:${g.status === 'Approved' ? 'var(--gw-success)' : 'var(--gw-error)'}"><span class="status__dot"></span>${g.status}</span>${[].concat(g.ta.slice(0, 1), g.disease.slice(0, 2)).map((t) => html`<span class="chip" style="height:18px;line-height:18px;font-size:10.5px">${t}</span>`)}</span>
                </span>
                ${s.grantId === g.id ? html`<span style="color:var(--gw-primary)">${icon('lock', 16)}</span>` : ''}
              </label>`)}
              ${c.matches.length ? '' : html`<div class="empty" style="padding:16px">No past grant has a “${s.title}” section with these tags. Remove a filter to see more.</div>`}
            </div>
          </div>
          ${!c.chosen && c.matches.length ? html`<div class="note-info">${icon('info', 16)}<span>Select a grant above to preview its “${s.title}” text.</span></div>` : ''}
          ${c.chosen ? html`<div class="note-warn">${icon('lock', 16)}<span>This section is locked to the text from <strong style="font-weight:500">${c.chosen.title}</strong>. It will not update automatically.</span></div>${preview(c, 'Locked to:')}` : ''}
        </div>`;
    }
    return html`
      <div class="rule-panel">
        <div class="eyebrow">Blank section</div>
        <p style="font-size:13px">The heading is inserted with an empty body. The writer completes this section by hand.</p>
        <div class="field">
          <label class="field__label" for="note">Guidance for the writer (optional)</label>
          <textarea id="note" class="outlined-textarea" rows="3" placeholder="e.g., List faculty with credentials and planned role." ${on('input', 'TemplateBuilder.note')}>${s.note}</textarea>
          <span class="field__help">Shown to the writer as placeholder text in the draft.</span>
        </div>
      </div>`;
  }

  GW.SectionConfig = function (c) {
    // c: { sec, idx, n, levelOptions, parentTitle, ruleOpen, F, ta, disease, matches, chosen, libCount }
    const s = c.sec; const r = RULES()[s.rule];
    const lv = s.level || 1;
    const toggle = (label, desc, on_, action, iconName) => html`
      <div class="toggle-row">
        ${iconName ? html`<span style="color:${on_ ? 'var(--gw-primary-700)' : 'var(--gw-ink-faint)'}">${icon(iconName, 18)}</span>` : ''}
        <div class="grow"><div style="font-weight:500">${label}</div><div class="muted" style="font-size:12px">${desc}</div></div>
        <button class="switch" role="switch" aria-checked="${GW.tf(on_)}" aria-label="${label}" ${on('click', 'TemplateBuilder.' + action)}><span class="switch__track"></span><span class="switch__knob"></span></button>
      </div>`;
    return html`
      <div class="pane-head">
        <div class="grow">
          <div class="eyebrow">${lv === 1 ? 'H1 · Section' : (lv === 2 ? 'H2 · Subsection' : 'H3 · Sub-subsection')}<span style="text-transform:none;letter-spacing:0;font-weight:400">${c.parentTitle ? '  ·  in ' + c.parentTitle : ''}</span></div>
          <h3 class="pane-title">${s.title}</h3>
        </div>
        <button class="icon-btn" title="Duplicate section" aria-label="Duplicate section" ${on('click', 'TemplateBuilder.duplicate', s.id)}>${icon('copy')}</button>
        <button class="icon-btn" title="Delete section" aria-label="Delete section" ${on('click', 'TemplateBuilder.remove', s.id)}>${icon('trash')}</button>
      </div>
      <div class="pane-body">
        <div class="config-grid">
          <div class="field">
            <span class="field__label">Section *</span>
            <div class="picked-section">
              <span class="lvl-tag lvl-${lv}">H${lv}</span>
              <span class="grow" style="display:flex;flex-direction:column"><span style="font-weight:500">${s.title}</span><span class="faint" style="font-size:11.5px">${c.libCount ? 'From the section library · found in ' + c.libCount + ' grants' : 'From the section library'}</span></span>
              <button class="btn btn--text btn--sm" ${on('click', 'TemplateBuilder.openReplace')}>Change</button>
            </div>
            <span class="field__help">Titles come from the section library so headings match past grants.</span>
          </div>
          <div class="field">
            <label class="field__label" for="lvl">Heading level *</label>
            <select id="lvl" class="outlined-select" ${on('change', 'TemplateBuilder.setLevel')}>${GW.options(c.levelOptions, String(lv))}</select>
            <span class="field__help">${c.idx === 0 ? 'The first section is always H1.' : (lv === 1 ? 'Top-level section in the table of contents.' : 'Nested under the section above it.')}</span>
          </div>
        </div>
        <div class="field" style="position:relative">
          <span class="field__label">Automation rule *</span>
          <button class="rule-picker" aria-haspopup="listbox" aria-expanded="${GW.tf(c.ruleOpen)}" ${on('click', 'TemplateBuilder.toggleRule')}>
            <span class="rule-ico rule-ico--${s.rule}">${icon(r.icon, 16)}</span>
            <span class="grow" style="text-align:left"><span style="display:block;font-weight:500">${r.label}</span><span class="muted" style="font-size:12px">${r.desc}</span></span>
            ${icon('chevronDown', 16)}
          </button>
          ${c.ruleOpen ? html`<ul class="menu" role="listbox" style="top:100%;left:0;right:0;margin-top:4px;max-height:none">
            ${Object.keys(RULES()).map((k) => html`<li role="option" aria-selected="${GW.tf(s.rule === k)}" class="menu__item" style="padding:8px 16px" ${on('click', 'TemplateBuilder.pickRule', k)}>
              <span class="rule-ico rule-ico--${k}">${icon(RULES()[k].icon, 16)}</span>
              <span class="grow"><span style="display:block;font-weight:500">${RULES()[k].label}</span><span class="muted" style="font-size:12px">${RULES()[k].desc}</span></span>
              ${s.rule === k ? html`<span class="check">${icon('check', 16)}</span>` : ''}</li>`)}
          </ul>` : ''}
        </div>
        ${ruleBody(c)}
        <div class="toggle-box">
          ${toggle(s.required ? 'Required section' : 'Optional section', s.required ? 'Writers can’t remove this section from their draft.' : 'Writers can remove this section from their draft.', s.required, 'toggleRequired')}
          ${toggle('Lock editing in Drafts', s.lockEdit ? 'Writers can read this section in the draft but can’t change it before export.' : 'Writers can edit this section in the draft.', s.lockEdit, 'toggleLock', 'lock')}
        </div>
      </div>
      <div class="pane-foot">
        <button class="btn btn--text" ${attr('disabled', c.idx === 0)} ${on('click', 'TemplateBuilder.prev')}>${icon('chevronLeft', 16)}Previous section</button>
        <button class="btn btn--text" ${attr('disabled', c.idx === c.n - 1)} ${on('click', 'TemplateBuilder.next')}>Next section${icon('chevronRight', 16)}</button>
      </div>`;
  };
})();
