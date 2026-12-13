export const useConfirmStore = defineStore('confirm', () => {
  const open = ref(false)
  const title = ref('')
  const body = ref('')
  const confirmLabel = ref('Delete')
  const onConfirm = ref<(() => void) | null>(null)

  function ask(
    dialogTitle: string,
    dialogBody: string,
    label: string,
    callback: () => void,
  ) {
    title.value = dialogTitle
    body.value = dialogBody
    confirmLabel.value = label
    onConfirm.value = callback
    open.value = true
  }

  function cancel() {
    open.value = false
    onConfirm.value = null
  }

  function confirm() {
    const fn = onConfirm.value
    open.value = false
    onConfirm.value = null
    if (fn) fn()
  }

  return {
    open,
    title,
    body,
    confirmLabel,
    ask,
    cancel,
    confirm,
  }
})
