/* ConfirmDialog — destructive confirmation.  Vue: components/GwConfirmDialog.vue (v-dialog max-width=480) or a useConfirm() composable */
(function () {
  const { html, on } = GW;
  const c = GW.component('ConfirmDialog', {
    state: () => ({ open: false, title: '', body: '', confirmLabel: 'Delete', onConfirm: null }),
    actions: {
      cancel() { this.set({ open: false }); },
      confirm() { const f = this.s.onConfirm; this.set({ open: false }); if (f) f(); }
    },
    render(s) {
      if (!s.open) return '';
      return html`
        <div class="dialog-scrim">
          <div class="dialog dialog--sm" role="alertdialog" aria-modal="true" aria-labelledby="cf-title">
            <div style="padding:24px 28px 8px">
              <h2 id="cf-title" class="dialog__title" style="margin-bottom:8px">${s.title}</h2>
              <p style="color:var(--gw-ink-2)">${s.body}</p>
            </div>
            <div class="row" style="justify-content:flex-end;gap:12px;padding:16px 20px">
              <button class="btn btn--outlined" ${on('click', 'ConfirmDialog.cancel')}>Cancel</button>
              <button class="btn btn--danger" ${on('click', 'ConfirmDialog.confirm')}>${s.confirmLabel}</button>
            </div>
          </div>
        </div>`;
    }
  });
  GW.confirm = (title, body, confirmLabel, onConfirm) => c.set({ open: true, title, body, confirmLabel, onConfirm });
})();
