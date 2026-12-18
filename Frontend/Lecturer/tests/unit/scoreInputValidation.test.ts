import { describe, expect, it } from 'vitest'
import {
  getScoreInputError,
  SCORE_LETTER_ERROR,
  SCORE_NEGATIVE_ERROR,
} from '@/features/lecturer/defense_management/utils/scoreInputValidation'

describe('getScoreInputError — ô điểm chấm hội đồng / phản biện', () => {
  it('ô trống hoặc số hợp lệ thì không báo lỗi', () => {
    expect(getScoreInputError('')).toBeNull()
    expect(getScoreInputError(undefined)).toBeNull()
    expect(getScoreInputError('8.5')).toBeNull()
    expect(getScoreInputError('10')).toBeNull()
  })

  it('có chữ cái thì báo lỗi chữ cái', () => {
    expect(getScoreInputError('abc')).toBe(SCORE_LETTER_ERROR)
    expect(getScoreInputError('8a')).toBe(SCORE_LETTER_ERROR)
    expect(getScoreInputError('tám')).toBe(SCORE_LETTER_ERROR)
  })

  it('số âm thì báo lỗi số âm', () => {
    expect(getScoreInputError('-5')).toBe(SCORE_NEGATIVE_ERROR)
    expect(getScoreInputError(' -0.5')).toBe(SCORE_NEGATIVE_ERROR)
  })
})
