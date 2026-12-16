import logoDhtl from '@/assets/images/logo_dhtl.png'
import tinosRegular from '@/assets/fonts/tinos/Tinos-Regular.ttf?url'
import tinosBold from '@/assets/fonts/tinos/Tinos-Bold.ttf?url'
import tinosItalic from '@/assets/fonts/tinos/Tinos-Italic.ttf?url'
import tinosBoldItalic from '@/assets/fonts/tinos/Tinos-BoldItalic.ttf?url'
import type { CouncilMember, DefenseMinutes, DefenseScoreBoard } from '../types'
import { timeOf } from './minutesDocument'
import { buildMinutesPdfDefinition, MINUTES_PDF_FONT, type TemplateMinutesData } from './minutesPdfDocument'

/**
 * Xuất biên bản bảo vệ ra PDF, bố cục theo đúng mẫu "6. Mẫu biên bảo bảo vệ HĐ đồ án" của Khoa CNTT.
 * - Cả Hội đồng: gộp nhiều sinh viên thành 1 file, mỗi sinh viên sang trang mới và đánh số trang lại từ 1.
 * - Từng sinh viên: mở PDF ở tab mới kèm hộp thoại in (nút "In / Xuất PDF" của StudentMinutesDialog).
 */

export interface CouncilMinutesEntry {
  minutes: DefenseMinutes
  board: DefenseScoreBoard
}

// Điểm đánh giá trên biên bản: điểm tổng kết (nếu đạt), không thì điểm TB Hội đồng (giống StudentMinutesDialog)
function scoreText(board: DefenseScoreBoard | undefined): string {
  if (!board) return ''
  if (board.finalScore !== null) return board.finalScore.toFixed(1)
  if (board.councilScore !== null) return board.councilScore.toFixed(1)
  return ''
}

/** Dữ liệu biên bản theo mẫu; điểm lấy từ bảng điểm của sinh viên (có thể chưa có) */
export function toTemplateMinutesData(
  minutes: DefenseMinutes,
  board: DefenseScoreBoard | undefined,
  members: CouncilMember[],
): TemplateMinutesData {
  return {
    councilName: minutes.councilName || minutes.councilCode,
    location: minutes.room || minutes.councilLocation,
    members: members.map((m) => ({ fullName: m.fullName, academicTitle: m.academicTitle, role: m.role })),
    studentName: minutes.studentName,
    className: minutes.className,
    topicName: minutes.topicName,
    supervisorName: minutes.supervisorName,
    slotOrder: minutes.slotOrder,
    startTime: timeOf(minutes.defenseStartTime),
    endTime: timeOf(minutes.defenseEndTime),
    presentationSummary: minutes.presentationSummary ?? '',
    qaContent: minutes.qaContent ?? '',
    councilConclusion: minutes.councilConclusion ?? '',
    revisionRequired: minutes.revisionRequired,
    revisionRequirement: minutes.revisionRequirement ?? '',
    score: scoreText(board),
    date: minutes.defenseStartTime ? new Date(minutes.defenseStartTime) : new Date(),
  }
}

const absoluteUrl = (path: string) => new URL(path, window.location.origin).href

/** Đọc ảnh thành data URL để nhúng vào PDF */
async function imageDataUrl(path: string): Promise<string> {
  const blob = await (await fetch(path)).blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** Dựng PDF từ danh sách biên bản (tải pdfmake khi cần để không làm nặng bundle chính) */
async function createMinutesPdf(title: string, data: TemplateMinutesData[]) {
  const { default: pdfMake } = await import('pdfmake/build/pdfmake')
  pdfMake.addFonts({
    [MINUTES_PDF_FONT]: {
      normal: absoluteUrl(tinosRegular),
      bold: absoluteUrl(tinosBold),
      italics: absoluteUrl(tinosItalic),
      bolditalics: absoluteUrl(tinosBoldItalic),
    },
  })
  const logo = await imageDataUrl(logoDhtl)
  return pdfMake.createPdf(buildMinutesPdfDefinition(title, data, logo))
}

/** Dựng và tải file PDF biên bản của cả Hội đồng */
export async function exportCouncilMinutesPdf(
  filename: string,
  entries: CouncilMinutesEntry[],
  members: CouncilMember[],
): Promise<void> {
  const pdf = await createMinutesPdf(
    filename.replace(/\.pdf$/i, ''),
    entries.map(({ minutes, board }) => toTemplateMinutesData(minutes, board, members)),
  )
  await pdf.download(filename)
}

/**
 * Mở biên bản của 1 sinh viên ở tab mới kèm hộp thoại in (in giấy hoặc "Lưu thành PDF").
 * Phải mở tab ngay lúc bấm (trước khi chờ dựng PDF), nếu không trình duyệt sẽ chặn popup.
 */
export async function printStudentMinutesPdf(title: string, data: TemplateMinutesData): Promise<void> {
  const win = window.open('', '_blank')
  if (!win) throw new Error('Trình duyệt đã chặn cửa sổ mới')
  try {
    const pdf = await createMinutesPdf(title, [data])
    await pdf.print(win)
  } catch (error) {
    win.close()
    throw error
  }
}
