export type ToastKind = 'ok' | 'info' | 'neutral' | 'warn'

export interface ToastAction {
  label: string
  run: () => void
}

export interface ToastOptions {
  kind?: ToastKind
  title?: string
  undo?: () => void
  action?: ToastAction
  ms?: number
}

export interface BellNotificationAction {
  label: string
  kind: 'review-grant' | 'open-draft'
  grantId?: string
  draftId?: string
}

export interface BellNotificationItem {
  id: string
  title: string
  message: string
  kind: ToastKind
  timestamp: string
  read: boolean
  action?: BellNotificationAction
}

export const useNotificationsStore = defineStore('notifications', () => {
  const id = ref(0)
  const msg = ref('')
  const title = ref('')
  const kind = ref<ToastKind>('ok')
  const undoFn = ref<(() => void) | null>(null)
  const actionObj = ref<ToastAction | null>(null)

  const feed = ref<BellNotificationItem[]>([])
  const bellOpen = ref(false)
  let seq = 0

  const unreadCount = computed(() => feed.value.filter(item => !item.read).length)

  function push(message: string, opts: ToastOptions = {}) {
    const proto = usePrototypeStore()
    id.value += 1
    msg.value = message
    title.value = opts.title || ''
    kind.value = opts.kind || 'ok'
    undoFn.value = opts.undo || null
    actionObj.value = opts.action || null
    proto.registerTimeout('toast-hide', opts.ms || 5000, () => {
      msg.value = ''
    })
  }

  function pushAsyncNotification(payload: {
    title: string
    message: string
    kind?: ToastKind
    ms?: number
    action?: BellNotificationAction
  }): BellNotificationItem {
    seq += 1
    const item: BellNotificationItem = {
      id: `notif-${Date.now()}-${seq}`,
      title: payload.title,
      message: payload.message,
      kind: payload.kind ?? 'ok',
      timestamp: 'Just now',
      read: false,
      action: payload.action,
    }
    feed.value.unshift(item)

    push(payload.message, {
      title: payload.title,
      kind: item.kind,
      ms: payload.ms ?? 9000,
      action: payload.action
        ? {
            label: payload.action.label,
            run: () => {
              void runBellAction(item.id)
            },
          }
        : undefined,
    })

    return item
  }

  async function runBellAction(notificationId: string) {
    const item = feed.value.find(n => n.id === notificationId)
    if (item) {
      item.read = true
    }
    bellOpen.value = false
    dismiss()

    const action = item?.action
    if (!action) return

    if (action.kind === 'review-grant' && action.grantId) {
      await useLibraryStore().openReviewDrawerCrossTab(action.grantId)
    }
    else if (action.kind === 'open-draft' && action.draftId) {
      const proto = usePrototypeStore()
      if (typeof navigateTo === 'function') {
        await navigateTo({
          path: `/drafts/${action.draftId}/edit`,
          query: { scenario: proto.scenario },
        })
      }
    }
  }

  function markRead(notificationId: string) {
    const item = feed.value.find(n => n.id === notificationId)
    if (item) item.read = true
  }

  function markAllRead() {
    for (const item of feed.value) {
      item.read = true
    }
  }

  function clearFeed() {
    feed.value = []
  }

  function dismiss() {
    usePrototypeStore().clearTimer('toast-hide')
    msg.value = ''
  }

  function resetAll() {
    dismiss()
    feed.value = []
    bellOpen.value = false
  }

  function triggerUndo() {
    const fn = undoFn.value
    dismiss()
    if (fn) fn()
  }

  function triggerAction() {
    const act = actionObj.value
    dismiss()
    if (act) act.run()
  }

  return {
    id,
    msg,
    title,
    kind,
    undoFn,
    actionObj,
    feed,
    bellOpen,
    unreadCount,
    push,
    pushAsyncNotification,
    runBellAction,
    markRead,
    markAllRead,
    clearFeed,
    dismiss,
    resetAll,
    triggerUndo,
    triggerAction,
  }
})
