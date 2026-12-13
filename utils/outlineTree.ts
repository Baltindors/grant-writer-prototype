import type { TemplateSection } from '~/types/grantWriter'

export function sectionLevel(section: Pick<TemplateSection, 'level'>): 1 | 2 | 3 {
  return section.level || 1
}

/** Returns the exclusive end index of the section at `index` plus all its nested descendants. */
export function blockEnd(sections: TemplateSection[], index: number): number {
  let j = index + 1
  const baseLevel = sectionLevel(sections[index])
  while (j < sections.length && sectionLevel(sections[j]) > baseLevel) {
    j += 1
  }
  return j
}

/** Ensures index 0 is H1 and no section jumps more than +1 level deeper than its predecessor. */
export function normalizeOutline(sections: TemplateSection[]): TemplateSection[] {
  let prev = 0
  return sections.map((sec, idx) => {
    let level = Math.max(1, Math.min(3, sectionLevel(sec)))
    if (idx === 0) level = 1
    if (level > prev + 1) level = prev + 1
    prev = level
    const typedLevel = level as 1 | 2 | 3
    return typedLevel === sec.level ? sec : { ...sec, level: typedLevel }
  })
}

export function prevSibling(sections: TemplateSection[], index: number): number {
  const targetLevel = sectionLevel(sections[index])
  let k = index - 1
  while (k >= 0 && sectionLevel(sections[k]) > targetLevel) {
    k -= 1
  }
  return k >= 0 && sectionLevel(sections[k]) === targetLevel ? k : -1
}

export function nextSibling(sections: TemplateSection[], index: number): number {
  const end = blockEnd(sections, index)
  if (end < sections.length && sectionLevel(sections[end]) === sectionLevel(sections[index])) {
    return end
  }
  return -1
}

/** Moves a section together with all its descendants to the target index, then normalizes levels. */
export function moveBlock(sections: TemplateSection[], from: number, to: number): TemplateSection[] {
  if (from < 0 || to < 0 || from >= sections.length || to >= sections.length) return sections
  const end = blockEnd(sections, from)
  if (from === to || (to >= from && to < end)) return sections
  const block = sections.slice(from, end)
  const rest = sections.slice(0, from).concat(sections.slice(end))
  const target = sections[to]
  let at = rest.indexOf(target)
  if (at < 0) return sections
  if (to > from) {
    let j = at + 1
    while (j < rest.length && sectionLevel(rest[j]) > sectionLevel(target)) {
      j += 1
    }
    at = j
  }
  return normalizeOutline(rest.slice(0, at).concat(block, rest.slice(at)))
}

/** Returns setup issue message if section is incomplete, otherwise empty string. */
export function issueOfSection(section: Pick<TemplateSection, 'rule' | 'prompt' | 'grantId'>): string {
  if (section.rule === 'unset') return 'Rule not specified'
  if (section.rule === 'ai' && !section.prompt.trim()) return 'Needs prompt'
  if (section.rule === 'specific' && !section.grantId) return 'Needs source grant'
  return ''
}
