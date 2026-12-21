import { apiClient, API_ENDPOINTS } from '@/shared/api'
import type { ApiResponse } from '@/shared/types'
import type { StudentScoreResponse, StudentScoreRow } from '../types/score.types'

// Mức đạt (BE: ScoreConstants.PASS_SCORE), dùng chung cho điểm hướng dẫn và phản biện. examinerScore BE đã làm tròn 1 chữ số
const PASS_SCORE = 5.5

// Ghi chú dòng Hướng dẫn. Điểm hướng dẫn < 5.5 thì đề tài bị đình chỉ, không được đi phản biện. Đạt / chưa có điểm → để trống
export const advisorNote = (s: StudentScoreResponse): string | null =>
  s.advisorScore !== null && s.advisorScore < PASS_SCORE
    ? 'Không đủ điều kiện tham gia phản biện do điểm hướng dẫn < 5.5'
    : null

// Ghi chú dòng Phản biện. Mỗi phiếu GVPB < 5.5 là "Không đạt", chỉ cần 1 phiếu như vậy là cả phần phản biện không đạt,
// nên điểm trung bình vẫn có thể >= 5.5, hoặc chưa có điểm trung bình (GVPB còn lại chưa chấm). Đạt / chưa có kết quả → để trống
export const examinerNote = (s: StudentScoreResponse): string | null => {
  if (s.examinerPassed !== false) return null
  return s.examinerScore !== null && s.examinerScore < PASS_SCORE
    ? 'Điểm phản biện không đạt do điểm trung bình < 5.5'
    : 'Điểm phản biện không đạt do một đầu điểm < 5.5'
}

// Chuyển response thành 3 dòng của bảng điểm
export const toScoreRows = (s: StudentScoreResponse): StudentScoreRow[] => [
  { key: 'advisor', label: 'Hướng dẫn', score: s.advisorScore, note: advisorNote(s) },
  {
    key: 'examiner',
    label: 'Phản biện',
    score: s.examinerScore,
    passed: s.examinerPassed,
    note: examinerNote(s),
  },
  { key: 'council', label: 'Hội đồng', score: s.councilScore },
]

export const scoreService = {
  // Không truyền semesterId = học kỳ hiện tại
  getMyScore: async (semesterId?: string): Promise<StudentScoreResponse> => {
    const res = await apiClient.get<ApiResponse<StudentScoreResponse>>(
      API_ENDPOINTS.student.myScore,
      {
        params: semesterId ? { semesterId } : undefined,
        // 3049 / 3022 là trạng thái bình thường → trang tự hiển thị, không toast đỏ
        skipErrorToast: true,
      },
    )
    return res.data.data
  },
}
