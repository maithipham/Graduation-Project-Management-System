import { describe, expect, it } from 'vitest'
import { advisorNote, examinerNote, toScoreRows } from '@/features/score_management/services/score.service'
import type { StudentScoreResponse } from '@/features/score_management/types/score.types'

// Response mẫu của GET /thesis-score/my-score, ghi đè từng trường theo case
function makeScore(overrides: Partial<StudentScoreResponse> = {}): StudentScoreResponse {
  return {
    semesterPublicId: 'sem-1',
    semesterName: 'Học kỳ 1 năm học 2026-2027',
    topicPublicId: 'topic-1',
    topicName: 'Đề tài mẫu',
    advisorScore: 7,
    examinerScore: null,
    examinerPassed: null,
    councilScore: null,
    finalScore: null,
    ...overrides,
  }
}

describe('examinerNote - ghi chú dòng Phản biện', () => {
  it('trung bình >= 5.5 nhưng không đạt (có một phiếu < 5.5) → do một đầu điểm < 5.5', () => {
    expect(examinerNote(makeScore({ examinerScore: 5.6, examinerPassed: false }))).toBe(
      'Điểm phản biện không đạt do một đầu điểm < 5.5',
    )
  })

  it('trung bình đúng bằng 5.5 nhưng không đạt → do một đầu điểm < 5.5', () => {
    expect(examinerNote(makeScore({ examinerScore: 5.5, examinerPassed: false }))).toBe(
      'Điểm phản biện không đạt do một đầu điểm < 5.5',
    )
  })

  it('trung bình < 5.5 → do điểm trung bình < 5.5', () => {
    expect(examinerNote(makeScore({ examinerScore: 5.0, examinerPassed: false }))).toBe(
      'Điểm phản biện không đạt do điểm trung bình < 5.5',
    )
  })

  it('một GVPB chấm < 5.5, người còn lại chưa chấm (chưa có điểm) → do một đầu điểm < 5.5', () => {
    expect(examinerNote(makeScore({ examinerScore: null, examinerPassed: false }))).toBe(
      'Điểm phản biện không đạt do một đầu điểm < 5.5',
    )
  })

  it('đạt phản biện → để trống', () => {
    expect(examinerNote(makeScore({ examinerScore: 7.2, examinerPassed: true }))).toBeNull()
  })

  it('chưa có kết quả phản biện → để trống', () => {
    expect(examinerNote(makeScore())).toBeNull()
  })
})

describe('advisorNote - ghi chú dòng Hướng dẫn', () => {
  it('điểm hướng dẫn < 5.5 → không đủ điều kiện tham gia phản biện', () => {
    expect(advisorNote(makeScore({ advisorScore: 5.4 }))).toBe(
      'Không đủ điều kiện tham gia phản biện do điểm hướng dẫn < 5.5',
    )
  })

  it('điểm hướng dẫn đúng bằng 5.5 → để trống', () => {
    expect(advisorNote(makeScore({ advisorScore: 5.5 }))).toBeNull()
  })

  it('chưa có điểm hướng dẫn → để trống', () => {
    expect(advisorNote(makeScore({ advisorScore: null }))).toBeNull()
  })
})

describe('toScoreRows - cột Ghi chú', () => {
  it('dòng Phản biện có ghi chú khi không đạt; dòng Hướng dẫn đạt để trống; dòng Hội đồng không có ghi chú', () => {
    const rows = toScoreRows(makeScore({ examinerScore: 5.6, examinerPassed: false }))
    expect(rows.map((r) => r.key)).toEqual(['advisor', 'examiner', 'council'])
    expect(rows.find((r) => r.key === 'examiner')?.note).toBe(
      'Điểm phản biện không đạt do một đầu điểm < 5.5',
    )
    expect(rows.find((r) => r.key === 'advisor')?.note).toBeNull()
    expect(rows.find((r) => r.key === 'council')?.note).toBeUndefined()
  })

  it('điểm hướng dẫn < 5.5 → ghi chú nằm ở dòng Hướng dẫn', () => {
    const rows = toScoreRows(makeScore({ advisorScore: 4 }))
    expect(rows.find((r) => r.key === 'advisor')?.note).toBe(
      'Không đủ điều kiện tham gia phản biện do điểm hướng dẫn < 5.5',
    )
    expect(rows.find((r) => r.key === 'examiner')?.note).toBeNull()
  })
})
