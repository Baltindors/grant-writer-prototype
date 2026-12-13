import type { ProgramComponent } from '~/types/grantWriter'

export interface WizardValidationInput {
  name: string
  ta: string
  disease: string
  templateId: string
  conceptWords: number
  selectedComponentCount: number
}

export function countHtmlWords(html: string): number {
  const plain = (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .trim()
  return plain ? plain.split(/\s+/).length : 0
}

export const MIN_CONCEPT_WORDS = 15

export function isWizardStepValid(input: WizardValidationInput, step: 1 | 2 | 3 | 4): boolean {
  const step1 = Boolean(input.name.trim() && input.ta && input.disease && input.templateId)
  if (step === 1) return step1
  if (step === 2) return step1 && input.conceptWords >= MIN_CONCEPT_WORDS
  if (step === 3) return step1 && input.conceptWords >= MIN_CONCEPT_WORDS && input.selectedComponentCount > 0
  return step1 && input.conceptWords >= MIN_CONCEPT_WORDS && input.selectedComponentCount > 0
}

export function unionEvaluationRules(selected: ProgramComponent[]): string[] {
  const rules: string[] = []
  for (const comp of selected) {
    for (const rule of comp.rules) {
      if (!rules.includes(rule)) rules.push(rule)
    }
  }
  return rules
}
