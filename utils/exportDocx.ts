import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import type { EditorDraftDoc, GrantRecord, ProgramComponentRow } from '~/types/grantWriter'

export function parseLearnerNumber(raw: string): number {
  const n = Number.parseInt(String(raw || '').replace(/[^0-9]/g, ''), 10)
  return Number.isNaN(n) ? 0 : n
}

export function sumLearners(
  rows: ProgramComponentRow[],
  overrides: Record<string, string>,
): number {
  return rows.reduce((acc, row) => {
    const val = overrides[row.id] !== undefined ? overrides[row.id] : row.learners
    return acc + parseLearnerNumber(val)
  }, 0)
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim()
}

export async function buildDraftDocxBlob(
  doc: EditorDraftDoc,
  sectionHtmlOverrides: Record<number, string>,
  learnerOverrides: Record<string, string>,
  budgetOverride: string,
): Promise<Blob> {
  const children: Array<Paragraph | Table> = []

  children.push(
    new Paragraph({
      children: [new TextRun({ text: 'PRIME EDUCATION', bold: true, color: '1147A1', size: 22 })],
      spacing: { after: 120 },
    }),
    new Paragraph({
      text: doc.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 160 },
    }),
    new Paragraph({
      children: [new TextRun({ text: `${doc.scope}  •  Template: ${doc.template}`, color: '616161', size: 20 })],
      spacing: { after: 320 },
    }),
  )

  doc.sections.forEach((sec, idx) => {
    if (sec.type === 'group' || sec.cover) return

    if (idx > 0 && sec.level === 1 && doc.pageBreakBefore.includes(sec.title)) {
      children.push(new Paragraph({ children: [new PageBreak()] }))
    }

    const headingLevel =
      sec.level === 1 ? HeadingLevel.HEADING_1 : sec.level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3

    children.push(
      new Paragraph({
        text: sec.title,
        heading: headingLevel,
        spacing: { before: 240, after: 120 },
      }),
    )

    if (sec.type === 'component') {
      const total = sumLearners(doc.componentRows, learnerOverrides).toLocaleString('en-US')
      const headerRow = new TableRow({
        tableHeader: true,
        children: ['Program Components', 'Anticipated Dates', 'Est. Learners'].map(
          label =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, color: 'auto', fill: '1147A1' },
              children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, color: 'FFFFFF', size: 20 })] })],
            }),
        ),
      })

      const bodyRows = doc.componentRows.map((row) => {
        const learners = learnerOverrides[row.id] !== undefined ? learnerOverrides[row.id] : row.learners
        const bulletParas = [
          new Paragraph({ children: [new TextRun({ text: row.title, bold: true, size: 20 })], spacing: { after: 60 } }),
          ...row.bullets.map(b => new Paragraph({ text: `• ${b.t}`, spacing: { after: 40 } })),
        ]
        return new TableRow({
          children: [
            new TableCell({ width: { size: 58, type: WidthType.PERCENTAGE }, children: bulletParas }),
            new TableCell({ width: { size: 26, type: WidthType.PERCENTAGE }, children: [new Paragraph(row.dates)] }),
            new TableCell({ width: { size: 16, type: WidthType.PERCENTAGE }, children: [new Paragraph(learners || '—')] }),
          ],
        })
      })

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, ...bodyRows],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: `Total Est. Learners: ${total}   •   Total Budget: ${budgetOverride || doc.budget}`, bold: true, size: 20 }),
          ],
          spacing: { before: 120, after: 200 },
        }),
      )
      return
    }

    const overrideHtml = sectionHtmlOverrides[idx]
    const paragraphs = overrideHtml
      ? stripHtml(overrideHtml).split('\n').filter(Boolean)
      : sec.paras

    for (const para of paragraphs) {
      children.push(new Paragraph({ text: para, spacing: { after: 140 } }))
    }

    const blocks = doc.blocks[sec.key] || []
    for (const blk of blocks) {
      if (blk.type === 'callout' && blk.text) {
        children.push(
          new Paragraph({
            border: { left: { style: BorderStyle.SINGLE, size: 18, color: '1147A1' } },
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'EEF5FC' },
            children: [new TextRun({ text: blk.text, bold: true, color: '212121', size: 21 })],
            spacing: { before: 120, after: 160 },
          }),
        )
      }
      else if (blk.type === 'quote' && blk.text) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: blk.text, italics: true, bold: true, color: '1147A1', size: 22 }),
              ...(blk.attr ? [new TextRun({ text: `  ${blk.attr}`, color: '424242', size: 20 })] : []),
            ],
            spacing: { before: 120, after: 160 },
          }),
        )
      }
      else if (blk.type === 'image' && blk.item) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `[Image: ${blk.item.file} — ${blk.caption || blk.alt || blk.item.desc}]`, italics: true, color: '616161' })],
            spacing: { before: 100, after: 140 },
          }),
        )
      }
    }
  })

  const wordDoc = new Document({
    sections: [{ children }],
  })

  return Packer.toBlob(wordDoc)
}

export async function buildHistoricalGrantDocxBlob(grant: GrantRecord): Promise<Blob> {
  const children: Array<Paragraph> = [
    new Paragraph({
      children: [new TextRun({ text: 'PRIME EDUCATION · HISTORICAL GRANT ARCHIVE', bold: true, color: '1147A1', size: 20 })],
      spacing: { after: 120 },
    }),
    new Paragraph({
      text: grant.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 140 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `${grant.ta}  •  ${grant.disease}  •  Status: ${grant.status}  •  Ingested: ${grant.date}`,
          color: '616161',
          size: 20,
        }),
      ],
      spacing: { after: 80 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Formats: ${grant.formats.join(', ') || '—'}   |   Supporters: ${grant.supporters.join(', ') || '—'}`,
          color: '616161',
          size: 19,
        }),
      ],
      spacing: { after: 280 },
    }),
  ]

  const sections = (grant.sections || []).filter(s => !s.archived)
  if (sections.length > 0) {
    for (const sec of sections) {
      const headingLevel =
        sec.level === 1 ? HeadingLevel.HEADING_1 : sec.level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3
      children.push(
        new Paragraph({
          text: sec.heading,
          heading: headingLevel,
          spacing: { before: 220, after: 100 },
        }),
        new Paragraph({
          text: sec.excerpt,
          spacing: { after: 140 },
        }),
      )
    }
  }
  else {
    children.push(
      new Paragraph({
        text: 'Parsed Historical Grant Content',
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 200, after: 120 },
      }),
      new Paragraph({
        text: `Placeholder .docx export generated for demo historical grant “${grant.title}” (${grant.file}). In production, this downloads the original uploaded .docx artifact from object storage.`,
        spacing: { after: 140 },
      }),
    )
  }

  const wordDoc = new Document({
    sections: [{ children }],
  })
  return Packer.toBlob(wordDoc)
}

export function triggerBrowserDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const safeName = filename.endsWith('.docx') ? filename : `${filename}.docx`
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = safeName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
