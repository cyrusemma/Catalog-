import { describe, expect, it } from 'vitest'
import { formatPrice, moneyAmount } from './utils'

describe('prices', () => {
  it('drops ".00" from whole amounts but keeps real pesewas', () => {
    expect(moneyAmount(160)).toBe('160')
    expect(moneyAmount(4.5)).toBe('4.50')
    expect(moneyAmount(42.35)).toBe('42.35')
    expect(moneyAmount(0)).toBe('0')
  })

  it('rounds to the nearest pesewa first', () => {
    expect(moneyAmount(9.999)).toBe('10')
    expect(moneyAmount(9.994)).toBe('9.99')
  })

  it('never crashes on missing or text prices from old rows', () => {
    expect(formatPrice(null)).toBe('GH₵ 0')
    expect(formatPrice(undefined)).toBe('GH₵ 0')
    expect(formatPrice('25' as unknown as number)).toBe('GH₵ 25')
  })
})
