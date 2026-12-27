import { describe, expect, it } from 'vitest'
import { designForTemplate } from './design'
import { buildGuidedDesign, defaultAnswers, getBusiness } from './presets'
import { findSampleText, isDefaultTagline } from './sampleText'

describe('findSampleText', () => {
  it('flags a template’s sample words left on the page', () => {
    const hits = findSampleText(designForTemplate('fresh'))
    const texts = hits.map(h => h.text)
    expect(texts).toContain('Pressed fresh every morning. Order before 2pm for same-day delivery.')
    expect(texts).toContain('See the menu')
    expect(texts).not.toContain('Opening hours & delivery')
  })

  it('stops flagging a line the merchant kept, and ignores hidden sections', () => {
    const d = designForTemplate('fresh')
    const notice = d.sections.find(s => s.type === 'notice')!
    const kept = { ...d, options: { ...d.options!, keptText: [notice.props.text!] } }
    expect(findSampleText(kept).some(h => h.sectionId === notice.id)).toBe(false)
    const hidden = { ...d, sections: d.sections.map(s => (s.id === notice.id ? { ...s, hidden: true } : s)) }
    expect(findSampleText(hidden).some(h => h.sectionId === notice.id)).toBe(false)
  })

  it('passes changed words', () => {
    const d = designForTemplate('fresh')
    d.sections = d.sections.map(s => (s.type === 'notice' ? { ...s, props: { text: 'Gold-plated rings, made in Accra.' } } : s))
    expect(findSampleText(d).some(h => h.text.startsWith('Gold-plated'))).toBe(false)
  })

  it('does not flag guide wording written for the shop’s own business', () => {
    const food = getBusiness('food')!
    const d = buildGuidedDesign({ ...defaultAnswers(food, ''), template: 'kitchen' })
    expect(findSampleText(d).map(h => h.text)).not.toContain(food.copy.contact.text)
  })

  it('spots the old default tagline', () => {
    expect(isDefaultTagline('Discover Amazing Products')).toBe(true)
    expect(isDefaultTagline('Handmade beads from Kumasi')).toBe(false)
  })
})
