import type {
  ConferenceContext,
  DraftRecord,
  EditorDraftDoc,
  LibraryImage,
  ProgramComponentRow,
} from '~/types/grantWriter'
import { createSampleEditorDoc } from '~/data/seedFull'
import { MASTER_COMPONENTS, wizardSectionsForTemplate } from '~/data/sampleUploads'
import { buildDraftDocxBlob, triggerBrowserDownload } from '~/utils/exportDocx'

export const useDraftsStore = defineStore('drafts', () => {
  const drafts = ref<DraftRecord[]>([])
  const images = ref<LibraryImage[]>([])
  const editorDocs = ref<Record<string, EditorDraftDoc>>({})

  function loadFromSnapshot(payload: {
    drafts: DraftRecord[]
    images: LibraryImage[]
    editorDocs: Record<string, EditorDraftDoc>
  }) {
    drafts.value = structuredClone(payload.drafts)
    images.value = structuredClone(payload.images)
    editorDocs.value = structuredClone(payload.editorDocs)
  }

  function toSnapshot() {
    return {
      drafts: structuredClone(drafts.value),
      images: structuredClone(images.value),
      editorDocs: structuredClone(editorDocs.value),
    }
  }

  function getOrCreateEditorDoc(draftId: string): EditorDraftDoc {
    if (editorDocs.value[draftId]) {
      return editorDocs.value[draftId]
    }
    const draft = drafts.value.find(d => d.id === draftId)
    if (!draft || draftId === 'd0') {
      const sample = createSampleEditorDoc()
      editorDocs.value[sample.id] = sample
      return sample
    }
    const cloned = createSampleEditorDoc()
    cloned.id = draft.id
    cloned.title = draft.name
    cloned.template = draft.template
    cloned.templateId = draft.templateId || 't7'
    cloned.exportName = `${draft.name.replace(/[^a-z0-9]+/gi, '_')}_Draft1.docx`
    editorDocs.value[draft.id] = cloned
    return cloned
  }

  function createGeneratedDraft(payload: {
    name: string
    ta: string
    disease: string
    templateId: string
    templateName: string
    componentIds: string[]
    includedCount: number
    aiCount: number
    conceptHtml: string
    conferenceContext?: ConferenceContext | null
  }): DraftRecord {
    const proto = usePrototypeStore()
    for (const d of drafts.value) d.fresh = false

    const id = `dn-${Date.now()}`
    const conf = payload.conferenceContext && payload.conferenceContext.name.trim()
      ? payload.conferenceContext
      : null
    const confDateRange = conf?.startDate && conf?.endDate
      ? `${conf.startDate} – ${conf.endDate}`
      : conf?.startDate || ''
    const record: DraftRecord = {
      id,
      name: payload.name,
      meta: `${payload.ta} · ${payload.disease} · ${payload.includedCount} sections`,
      template: payload.templateName,
      templateId: payload.templateId,
      date: 'Today',
      by: 'L. Sanchez',
      status: 'Generating',
      progress: 'Starting…',
      editor: true,
      fresh: true,
    }

    // Build an editor doc tailored to the wizard selections & per-section retrieval rules
    const templatesStore = useTemplatesStore()
    const tpl = templatesStore.templates.find(t => t.id === payload.templateId)
    const templateSecs = tpl?.sections && tpl.sections.length ? tpl.sections : null
    const secSpecs = wizardSectionsForTemplate(payload.templateId)
    const rows: ProgramComponentRow[] = payload.componentIds.map((cid, idx) => {
      const comp = MASTER_COMPONENTS.find(c => c.id === cid)
      const isSymposium = cid === 'symposium' && Boolean(conf)
      const bullets = [
        { t: comp?.desc || 'Educational program component generated from wizard selection.' },
      ]
      if (isSymposium && conf) {
        bullets.push({
          t: `Anchored at ${conf.name}${conf.locationFormat ? ` (${conf.locationFormat})` : ''}.`,
        })
      }
      return {
        id: cid,
        type: comp?.label || cid,
        src: `Wizard Step 3 · item ${idx + 1}`,
        title: isSymposium && conf ? `${comp?.label || cid} — ${conf.name}` : (comp?.label || cid),
        dates: isSymposium && confDateRange ? confDateRange : 'Q2 – Q4 2026',
        learners: idx === 0 ? '250' : idx === 1 ? '1,500' : '120',
        bullets,
      }
    })

    const confNoteForSection = (sectionTitle: string): string => {
      if (!conf) return ''
      const t = sectionTitle.toLowerCase()
      if (/timeline|milestone|logistics|educational design|project design/.test(t)) {
        return ` Aligned with ${conf.name}${confDateRange ? ` (${confDateRange})` : ''}${conf.locationFormat ? ` · ${conf.locationFormat}` : ''}.`
      }
      if (/audience|recruit/.test(t) && conf.audienceProfile) {
        return ` Conference audience context (${conf.name}): ${conf.audienceProfile}.`
      }
      if (/executive|needs|gap/.test(t) && conf.scientificContext) {
        return ` Grounded in ${conf.name} scientific context: ${conf.scientificContext}`
      }
      return ''
    }

    const editorSections = templateSecs
      ? templateSecs.map((sec, idx) => {
          const ruleType: 'ai' | 'latest' | 'blank' =
            sec.rule === 'specific'
              ? 'latest'
              : sec.rule === 'unset'
                ? 'blank'
                : sec.rule
          if (ruleType === 'ai') {
            const retrieval = templatesStore.resolveSectionRetrieval(sec, {
              ta: payload.ta,
              disease: payload.disease,
            })
            const fallbackPrefix = retrieval.fallbackNote
              ? `[Note: ${retrieval.fallbackNote}.] `
              : ''
            const confSuffix = confNoteForSection(sec.title)
            return {
              key: `k${idx}`,
              title: sec.title,
              type: 'ai' as const,
              level: sec.level,
              sources: retrieval.grants,
              variant: retrieval.fallbackNote ? ` · ${retrieval.fallbackNote}` : undefined,
              locked: sec.lockEdit,
              paras: [
                `${fallbackPrefix}[AI-drafted “${sec.title}” for ${payload.name} (${payload.ta} · ${payload.disease}), grounded in your core concept and ${retrieval.passages} reference ${retrieval.passages === 1 ? 'passage' : 'passages'}.${confSuffix}]`,
              ],
            }
          }
          if (ruleType === 'latest') {
            return {
              key: `k${idx}`,
              title: sec.title,
              type: 'latest' as const,
              level: sec.level,
              tag: `Prime_${sec.title.replace(/\s+/g, '_')}`,
              locked: sec.lockEdit,
              paras: [`[Latest approved boilerplate text for “${sec.title}”.]`],
            }
          }
          const blankPlaceholder =
            conf && /timeline|milestone/i.test(sec.title)
              ? `Target conference milestone: ${conf.name}${confDateRange ? ` (${confDateRange})` : ''}${conf.locationFormat ? ` — ${conf.locationFormat}` : ''}.`
              : (sec.note || `Enter ${sec.title.toLowerCase()} details…`)
          return {
            key: `k${idx}`,
            title: sec.title,
            type: 'blank' as const,
            level: sec.level,
            locked: sec.lockEdit,
            placeholder: blankPlaceholder,
            paras: [],
          }
        })
      : secSpecs.map((spec, idx) => ({
          key: `k${idx}`,
          title: spec.title,
          type: spec.rule,
          level: 1 as const,
          sources: spec.rule === 'ai' ? 4 : undefined,
          tag: spec.rule === 'latest' ? `Prime_${spec.title.replace(/\s+/g, '_')}` : undefined,
          locked: spec.title === 'Accreditation',
          placeholder:
            spec.rule === 'blank'
              ? (conf && /timeline|milestone/i.test(spec.title)
                  ? `Target conference milestone: ${conf.name}${confDateRange ? ` (${confDateRange})` : ''}.`
                  : `Enter ${spec.title.toLowerCase()} details…`)
              : undefined,
          paras:
            spec.rule === 'blank' || spec.rule === 'component'
              ? []
              : [
                  spec.rule === 'ai'
                    ? `[AI-drafted “${spec.title}” for ${payload.name}, grounded in your core concept and matching ${payload.ta} · ${payload.disease} grants.${confNoteForSection(spec.title)}]`
                    : `[Latest approved boilerplate text for “${spec.title}”.]`,
                ],
        }))

    const doc: EditorDraftDoc = {
      id,
      title: payload.name,
      template: payload.templateName,
      templateId: payload.templateId,
      scope: `${payload.ta} · ${payload.disease}${conf ? ` · ${conf.name}` : ''}`,
      exportName: `${payload.name.replace(/[^a-z0-9]+/gi, '_')}_Draft1.docx`,
      sourceTags: `${payload.ta} · ${payload.disease}${conf ? ` · ${conf.name}` : ''}`,
      pageBreakBefore: ['Executive Summary', 'Needs Assessment', 'Educational Design & Format', 'Outcomes Measurement Plan'],
      sections: editorSections,
      blocks: {},
      componentRows: rows.length ? rows : createSampleEditorDoc().componentRows,
      audiencePrimary: conf?.audienceProfile || `Specialists and clinical teams managing ${payload.disease} in community and academic settings`,
      audienceSecondary: 'Advanced practice providers, pharmacists, and multidisciplinary care teams',
      budget: '$185,000',
    }

    editorDocs.value[id] = doc
    drafts.value.unshift(record)
    return record
  }

  function duplicateDraft(id: string) {
    const notifications = useNotificationsStore()
    const idx = drafts.value.findIndex(d => d.id === id)
    if (idx < 0) return
    const src = drafts.value[idx]
    const copy: DraftRecord = {
      ...src,
      id: `${src.id}-c${Date.now()}`,
      name: `${src.name} (Copy)`,
      date: 'Today',
      by: 'L. Sanchez',
      status: src.status === 'Generating' ? 'Generating' : 'Drafting',
      progress: src.status === 'Generating' ? src.progress : 'Not edited yet',
      editedSince: false,
      fresh: true,
    }
    drafts.value.splice(idx + 1, 0, copy)
    notifications.push(`Duplicated as “${copy.name}”.`)
  }

  async function exportDraftDocx(
    id: string,
    sectionHtmlOverrides: Record<number, string> = {},
    learnerOverrides: Record<string, string> = {},
    budgetOverride = '',
  ) {
    const notifications = useNotificationsStore()
    const d = drafts.value.find(x => x.id === id)
    if (d && d.status === 'Generating') return

    const doc = getOrCreateEditorDoc(id)
    if (d) {
      d.status = 'Exported'
      d.progress = 'Exported today'
      d.editedSince = false
      d.date = 'Today'
    }

    try {
      const blob = await buildDraftDocxBlob(doc, sectionHtmlOverrides, learnerOverrides, budgetOverride)
      triggerBrowserDownload(blob, doc.exportName)
      notifications.push(`Exported ${doc.exportName}. The draft is now marked Exported.`, { kind: 'ok' })
    }
    catch {
      notifications.push(`Exporting ${doc.exportName}. The draft is now marked Exported.`, { kind: 'info' })
    }
  }

  function deleteDraft(id: string) {
    const confirm = useConfirmStore()
    const notifications = useNotificationsStore()
    const d = drafts.value.find(x => x.id === id)
    if (!d) return
    confirm.ask(
      'Delete draft?',
      `“${d.name}” will be permanently deleted. Exported Word files aren’t affected.`,
      'Delete',
      () => {
        drafts.value = drafts.value.filter(x => x.id !== id)
        delete editorDocs.value[id]
        notifications.push(`Deleted “${d.name}”.`)
      },
    )
  }

  function uploadImage(file: File, targetSectionTitle: string): LibraryImage {
    const proto = usePrototypeStore()
    const notifications = useNotificationsStore()
    let src = ''
    try {
      src = URL.createObjectURL(file)
    }
    catch {
      src = ''
    }
    const id = `img-u-${Date.now()}`
    const item: LibraryImage = {
      id,
      kind: '',
      src,
      file: file.name,
      desc: 'AI is describing this image…',
      section: 'Analyzing…',
      alt: 'Generating alt text…',
      tags: file.name,
      pending: true,
    }
    images.value.unshift(item)

    proto.registerTimeout(`img-upload-${id}`, 1600, () => {
      const found = images.value.find(u => u.id === id)
      if (!found) return
      found.desc = '[AI-generated description of the uploaded image]'
      found.section = targetSectionTitle || 'Unassigned'
      found.alt = '[AI-generated alt text]'
      found.pending = false
      notifications.push(`Uploaded ${file.name} to the image library. Review its AI metadata.`)
    })

    return item
  }

  return {
    drafts,
    images,
    editorDocs,
    loadFromSnapshot,
    toSnapshot,
    getOrCreateEditorDoc,
    createGeneratedDraft,
    duplicateDraft,
    exportDraftDocx,
    deleteDraft,
    uploadImage,
  }
})
