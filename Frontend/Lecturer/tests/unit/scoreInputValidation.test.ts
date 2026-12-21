import { describe, expect, it } from 'vitest'
import {
  getScoreInputError,
  SCORE_DECIMAL_ERROR,
  SCORE_LETTER_ERROR,
  SCORE_NEGATIVE_ERROR,
  SCORE_RANGE_ERROR,
  SCORE_SPECIAL_CHAR_ERROR,
} from '@/features/lecturer/defense_management/utils/scoreInputValidation'

describe('getScoreInputError — ô điểm chấm hội đồng / phản biện', () => {
  it('ô trống hoặc số hợp lệ (kể cả biên 0, 10) thì không báo lỗi', () => {
    expect(getScoreInputError('')).toBeNull()
    expect(getScoreInputError(undefined)).toBeNull()
    expect(getScoreInputError('0')).toBeNull()
    expect(getScoreInputError('8.5')).toBeNull()
    expect(getScoreInputError('9.9')).toBeNull()
    expect(getScoreInputError('10')).toBeNull()
    expect(getScoreInputError('10.0')).toBeNull()
  })

  it('đang gõ dở "8." thì chưa báo lỗi', () => {
    expect(getScoreInputError('8.')).toBeNull()
  })

  it('có chữ cái thì báo lỗi chữ cái', () => {
    expect(getScoreInputError('abc')).toBe(SCORE_LETTER_ERROR)
    expect(getScoreInputError('8a')).toBe(SCORE_LETTER_ERROR)
    expect(getScoreInputError('tám')).toBe(SCORE_LETTER_ERROR)
  })

  it('có ký tự đặc biệt (kể cả dấu phẩy) thì báo lỗi ký tự đặc biệt', () => {
    expect(getScoreInputError('#')).toBe(SCORE_SPECIAL_CHAR_ERROR)
    expect(getScoreInputError('7@5')).toBe(SCORE_SPECIAL_CHAR_ERROR)
    expect(getScoreInputError('7,5')).toBe(SCORE_SPECIAL_CHAR_ERROR)
    expect(getScoreInputError('7..5')).toBe(SCORE_SPECIAL_CHAR_ERROR)
  })

  it('số âm thì báo lỗi số âm', () => {
    expect(getScoreInputError('-5')).toBe(SCORE_NEGATIVE_ERROR)
    expect(getScoreInputError(' -0.5')).toBe(SCORE_NEGATIVE_ERROR)
  })

  it('quá 1 chữ số thập phân thì báo lỗi thập phân', () => {
    expect(getScoreInputError('7.88')).toBe(SCORE_DECIMAL_ERROR)
    expect(getScoreInputError('10.00')).toBe(SCORE_DECIMAL_ERROR)
  })

  it('lớn hơn 10 thì báo lỗi ngoài phạm vi', () => {
    expect(getScoreInputError('10.1')).toBe(SCORE_RANGE_ERROR)
    expect(getScoreInputError('11')).toBe(SCORE_RANGE_ERROR)
  })
})
