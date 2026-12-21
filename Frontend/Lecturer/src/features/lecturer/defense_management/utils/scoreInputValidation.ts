// Kiểm tra ô điểm ngay khi giảng viên gõ (chấm hội đồng, chấm phản biện).
// Lỗi hiện luôn dưới ô, không chờ bấm Lưu / Nộp.
// Đang gõ dở (vd "8.") không báo lỗi; nếu để nguyên rồi bấm Lưu thì bước lưu sẽ báo.

export const SCORE_LETTER_ERROR = 'Điểm không được nhập chữ cái'
export const SCORE_SPECIAL_CHAR_ERROR = 'Điểm không được chứa ký tự đặc biệt'
export const SCORE_NEGATIVE_ERROR = 'Điểm không được âm'
export const SCORE_DECIMAL_ERROR = 'Điểm chỉ được tối đa 1 chữ số thập phân'
export const SCORE_RANGE_ERROR = 'Điểm phải từ 0 đến 10'

/** Trả câu lỗi của ô điểm, hoặc `null` nếu chưa thấy lỗi. Ô trống → `null` */
export function getScoreInputError(raw: string | null | undefined): string | null {
  const text = (raw ?? '').trim()
  if (text === '') return null
  // Có chữ cái (kể cả tiếng Việt có dấu)
  if (/\p{L}/u.test(text)) return SCORE_LETTER_ERROR
  // Số âm: dấu "-" ở đầu, phần sau chỉ có số (vd "-5", "-0.5", hoặc mới gõ "-")
  if (/^-[\d.]*$/.test(text)) return SCORE_NEGATIVE_ERROR
  // Chỉ chấp nhận chữ số và tối đa 1 dấu chấm; dấu phẩy, "#", khoảng trắng... đều là ký tự đặc biệt
  if (/[^\d.]/.test(text) || (text.match(/\./g) ?? []).length > 1) return SCORE_SPECIAL_CHAR_ERROR
  const decimals = text.split('.')[1] ?? ''
  if (decimals.length > 1) return SCORE_DECIMAL_ERROR
  if (Number(text) > 10) return SCORE_RANGE_ERROR
  return null
}
