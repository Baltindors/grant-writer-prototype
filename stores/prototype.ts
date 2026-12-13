import type { ScenarioId, ScenarioSnapshot } from '~/types/grantWriter'
import { createEmptyScenarioSeed } from '~/data/seedEmpty'
import { createFullScenarioSeed } from '~/data/seedFull'

interface ActiveTimer {
  kind: 'timeout' | 'interval'
  handle: ReturnType<typeof setTimeout>
}

function seedFor(id: ScenarioId): ScenarioSnapshot {
  return id === 'empty' ? createEmptyScenarioSeed() : createFullScenarioSeed()
}

export const usePrototypeStore = defineStore('prototype', () => {
  const scenario = ref<ScenarioId>('full')
  const initialized = ref(false)
  const qaDrawerOpen = ref(false)
  const timers = new Map<string, ActiveTimer>()

  function registerTimeout(key: string, ms: number, fn: () => void) {
    clearTimer(key)
    const handle = setTimeout(() => {
      timers.delete(key)
      fn()
    }, ms)
    timers.set(key, { kind: 'timeout', handle })
  }

  function registerInterval(key: string, ms: number, fn: () => void) {
    clearTimer(key)
    const handle = setInterval(fn, ms)
    timers.set(key, { kind: 'interval', handle })
  }

  function clearTimer(key: string) {
    const existing = timers.get(key)
    if (!existing) return
    if (existing.kind === 'timeout') clearTimeout(existing.handle)
    else clearInterval(existing.handle)
    timers.delete(key)
  }

  function cancelAllTimers() {
    for (const [key] of Array.from(timers.entries())) {
      clearTimer(key)
    }
  }

  function activeTimerCount(): number {
    return timers.size
  }

  function hydrateStores(snap: ScenarioSnapshot) {
    const taxonomy = useTaxonomyStore()
    const library = useLibraryStore()
    const templates = useTemplatesStore()
    const drafts = useDraftsStore()

    taxonomy.loadFromSnapshot(snap.taxonomy)
    library.loadFromSnapshot(snap.grants)
    templates.loadFromSnapshot({
      templates: snap.templates,
      sectionLibrary: snap.sectionLibrary,
      pastGrants: snap.pastGrants,
      pastGrantText: snap.pastGrantText,
    })
    drafts.loadFromSnapshot({
      drafts: snap.drafts,
      images: snap.images,
      editorDocs: snap.editorDocs,
    })
  }

  function initScenario(requested?: ScenarioId) {
    const target: ScenarioId = requested ?? 'full'
    cancelAllTimers()
    scenario.value = target
    hydrateStores(seedFor(target))
    initialized.value = true
  }

  function switchScenario(next: ScenarioId, silent = false) {
    if (initialized.value && scenario.value === next) return
    cancelAllTimers()
    useNotificationsStore().resetAll()
    useConfirmStore().cancel()
    scenario.value = next
    hydrateStores(seedFor(next))
    initialized.value = true
    if (!silent) {
      useNotificationsStore().push(
        next === 'empty'
          ? 'Switched to Day 0 — Empty State (No Files).'
          : 'Switched to Full Library — Active Production.',
        { kind: 'info' },
      )
    }
  }

  function resetCurrentScenario() {
    cancelAllTimers()
    useNotificationsStore().resetAll()
    useConfirmStore().cancel()
    const target = scenario.value
    hydrateStores(seedFor(target))
    initialized.value = true
    useNotificationsStore().push(
      target === 'empty'
        ? 'Reset Day 0 (Empty State) back to clean initial deployment.'
        : 'Reset Full Library back to clean initial seed data.',
      { kind: 'ok' },
    )
  }

  return {
    scenario,
    initialized,
    qaDrawerOpen,
    registerTimeout,
    registerInterval,
    clearTimer,
    cancelAllTimers,
    activeTimerCount,
    initScenario,
    switchScenario,
    resetCurrentScenario,
  }
})
