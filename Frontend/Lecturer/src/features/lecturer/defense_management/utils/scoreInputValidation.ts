// Kiểm tra nhanh ô điểm ngay khi giảng viên gõ (chấm hội đồng, chấm phản biện).
// Chỉ bắt 2 lỗi rõ ràng: có chữ cái và số âm. Lỗi định dạng khác (quá 10, nhiều chữ số lẻ)
// vẫn để bước Lưu / Nộp kiểm tra, tránh báo lỗi khi người dùng đang gõ dở (vd "8.").

export const SCORE_LETTER_ERROR = 'Điểm không được nhập chữ cái'
export const SCORE_NEGATIVE_ERROR = 'Điểm không được âm'

/** Trả câu lỗi của ô điểm, hoặc `null` nếu chưa thấy lỗi. Ô trống → `null` */
export function getScoreInputError(raw: string | null | undefined): string | null {
  const text = (raw ?? '').trim()
  if (text === '') return null
  // Có chữ cái (kể cả tiếng Việt có dấu)
  if (/\p{L}/u.test(text)) return SCORE_LETTER_ERROR
  if (text.startsWith('-')) return SCORE_NEGATIVE_ERROR
  return null
}
