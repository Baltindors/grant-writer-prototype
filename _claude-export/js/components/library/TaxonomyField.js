/*
 * Taxonomy fields used in the Upload dialog.
 *   GW.TaxonomySingle(cfg) -> Vue: components/taxonomy/TaxonomyAutocomplete.vue  (v-autocomplete, single)
 *   GW.TaxonomyMulti(cfg)  -> Vue: components/taxonomy/TaxonomyCombobox.vue      (v-combobox multiple chips closable)
 * Both show an orange NEW badge for staged values (is_new: true) and an ⓘ tooltip with the AI's matching note.
 * The owning component (cfg.ns) implements the actions: fieldFocus, fieldInput, fieldBlur, pick, addNew, multiKey,
 * removeChip, startEdit, editInput, editKey, editCommit.
 */
(function () {
  const { html, icon, on, attr, esc } = GW;
  const newBadge = html`<span class="badge-new">NEW</span>`;
  const infoTip = (text) => text ? html`<span class="info-tip" tabindex="0" role="img" aria-label="${text}">${icon('info', 15)}<span class="info-tip__box" role="tooltip">${text}</span></span>` : '';

  /** cfg: { ns, field, id, label, hint, value:{value,isNew,from}|null, q, open, options:[{value,label,isNew}], canAdd, addLabel, placeholder, disabled, after } */
  GW.TaxonomySingle = function (c) {
    const showing = c.open ? c.q : (c.value ? c.value.value : '');
    return html`
      <div class="field">
        <label class="field__label" for="${c.id}">${c.label} <span class="hint">${c.hint || ''}</span></label>
        <div class="field__control">
          <input id="${c.id}" class="field__input" type="text" role="combobox" autocomplete="off" aria-expanded="${GW.tf(c.open)}" aria-controls="${c.id}-list"
            placeholder="${c.placeholder || ''}" value="${showing}" ${attr('disabled', c.disabled)}
            ${on('focusin', c.ns + '.fieldFocus', c.field)} ${on('input', c.ns + '.fieldInput', c.field)} ${on('focusout', c.ns + '.fieldBlur', c.field)}>
          ${c.value && c.value.isNew && !c.open ? newBadge : ''}
          ${c.value && c.value.from && !c.open ? infoTip(c.value.from) : ''}
          ${icon('chevronDown', 16)}
        </div>
        ${c.after || ''}
        ${c.open ? html`
          <ul id="${c.id}-list" class="menu" role="listbox" style="top:54px;left:0;right:0">
            ${c.options.map((o) => html`<li role="option" aria-selected="${GW.tf(c.value && c.value.value === o.value)}" class="menu__item" ${on('mousedown', c.ns + '.pick', { field: c.field, value: o.value })}>
              <span>${o.label || o.value} ${o.isNew ? newBadge : ''}</span>${c.value && c.value.value === o.value ? html`<span class="check">${icon('check', 16)}</span>` : ''}</li>`)}
            ${!c.options.length && !c.canAdd ? html`<li class="menu__item" style="color:var(--gw-ink-muted);cursor:default">No matches</li>` : ''}
            ${c.canAdd ? html`<li role="option" aria-selected="false" class="menu__item menu__item--add" ${on('mousedown', c.ns + '.addNew', c.field)}>${icon('plus', 14)}${c.addLabel}</li>` : ''}
          </ul>` : ''}
      </div>`;
  };

  /** cfg: { ns, field, id, label, hint, chips:[{value,isNew,from}], editing:{i,text}|null, q, open, options:[string], canAdd, addLabel, placeholder, warn } */
  GW.TaxonomyMulti = function (c) {
    const chips = c.chips.map((x, i) => {
      if (c.editing && c.editing.i === i) {
        return html`<input class="chip-edit" type="text" value="${c.editing.text}" aria-label="Rename ${x.value}" data-autofocus="1"
          ${on('input', c.ns + '.editInput', c.field)} ${on('keydown', c.ns + '.editKey', c.field)} ${on('focusout', c.ns + '.editCommit', c.field)}>`;
      }
      return html`<span class="chip chip--lg ${x.isNew ? 'chip--new' : 'chip--primary'}">
        ${x.isNew ? html`<button class="chip__label-btn" type="button" title="Click to rename" ${on('click', c.ns + '.startEdit', { field: c.field, i: i })}>${x.value}</button>${newBadge}` : html`<span>${x.value}</span>`}
        ${infoTip(x.from)}
        <button class="chip__x" type="button" aria-label="Remove ${x.value}" ${on('click', c.ns + '.removeChip', { field: c.field, i: i })}>${icon('close', 12)}</button>
      </span>`;
    });
    return html`
      <div class="field" style="grid-column:1/-1">
        <label class="field__label" for="${c.id}">${c.label} <span class="hint">${c.hint || ''}</span></label>
        <div class="field__control field__control--wrap">
          ${chips}
          <input id="${c.id}" class="field__input" style="padding:2px 0" type="text" role="combobox" autocomplete="off" aria-expanded="${GW.tf(c.open)}" aria-controls="${c.id}-list"
            placeholder="${c.placeholder}" value="${c.q}"
            ${on('focusin', c.ns + '.fieldFocus', c.field)} ${on('input', c.ns + '.fieldInput', c.field)} ${on('focusout', c.ns + '.fieldBlur', c.field)} ${on('keydown', c.ns + '.multiKey', c.field)}>
        </div>
        ${c.warn ? html`<span class="field__help field__help--warn" role="alert">${c.warn}</span>` : ''}
        ${c.open && (c.options.length || c.canAdd) ? html`
          <ul id="${c.id}-list" class="menu" role="listbox" aria-multiselectable="true" style="${c.up ? 'bottom:100%;margin-bottom:4px' : 'top:100%;margin-top:-18px'};left:0;width:min(380px,100%)">
            ${c.options.map((o) => html`<li role="option" aria-selected="false" class="menu__item" ${on('mousedown', c.ns + '.pick', { field: c.field, value: o })}>${o}</li>`)}
            ${c.canAdd ? html`<li role="option" aria-selected="false" class="menu__item menu__item--add" ${on('mousedown', c.ns + '.addNew', c.field)}>${icon('plus', 14)}${c.addLabel}</li>` : ''}
          </ul>` : ''}
      </div>`;
  };

  // Focus newly rendered inline chip editors.
  document.addEventListener('gw:painted', () => {
    const el = document.querySelector('[data-autofocus="1"]');
    if (el && document.activeElement !== el && !el.dataset.focused) { el.dataset.focused = '1'; el.focus(); if (el.select) el.select(); }
  });
})();
