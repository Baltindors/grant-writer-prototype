/* Toast — top-right fly-in notification with optional Undo / action.  Vue: stores/notifications.ts (Pinia) + components/GwToast.vue (v-snackbar location="top right") */
(function () {
  const { html, icon, on } = GW;
  const t = GW.component('Toast', {
    state: () => ({ id: 0, msg: '', title: '', kind: 'ok', undo: null, action: null }),
    actions: {
      dismiss() { this.stop('hide'); this.set({ msg: '' }); },
      undo() { const u = this.s.undo; this.set({ msg: '' }); if (u) u(); },
      act() { const a = this.s.action; this.set({ msg: '' }); if (a) a.run(); }
    },
    render(s) {
      if (!s.msg) return '';
      const ico = s.kind === 'ok' ? html`<span style="color:var(--gw-success)">${icon('checkCircle', 20)}</span>` : '';
      return html`
        <div class="toast toast--${s.kind}" role="status" data-key="toast-${s.id}">
          ${ico}
          <div class="grow">
            ${s.title ? html`<div class="toast__title">${s.title}</div><div class="toast__msg">${s.msg}</div>` : html`<div class="toast__msg toast__msg--solo">${s.msg}</div>`}
            ${s.action ? html`<button class="btn btn--text btn--xs" style="margin:6px 0 0 -8px" ${on('click', 'Toast.act')}>${s.action.label}</button>` : ''}
          </div>
          ${s.undo ? html`<button class="btn btn--text btn--sm" ${on('click', 'Toast.undo')}>Undo</button>` : ''}
          <button class="icon-btn icon-btn--sm" aria-label="Dismiss" ${on('click', 'Toast.dismiss')}>${icon('close', 16)}</button>
        </div>`;
    }
  });
  /** GW.toast('Saved.', { kind: 'ok'|'info'|'neutral'|'warn', title, undo: fn, action: { label, run }, ms }) */
  GW.toast = function (msg, opts) {
    const o = opts || {};
    t.set({ id: t.s.id + 1, msg: msg, title: o.title || '', kind: o.kind || 'ok', undo: o.undo || null, action: o.action || null });
    t.after('hide', o.ms || 5000, () => t.set({ msg: '' }));
  };
})();
