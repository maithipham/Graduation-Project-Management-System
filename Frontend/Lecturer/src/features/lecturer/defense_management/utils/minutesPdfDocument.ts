import type { Column, Content, ContentSection, TDocumentDefinitions } from 'pdfmake/interfaces'
import type { CouncilMemberRole } from '../types'

/**
 * Dựng định nghĩa file PDF (pdfmake) cho biên bản bảo vệ đồ án theo đúng mẫu
 * "6. Mẫu biên bảo bảo vệ HĐ đồ án" của Khoa CNTT: A4, chữ Times 12pt (font Tinos cùng kích thước chữ),
 * lề trái 3 cm, giãn dòng 1,5, số trang ở góc phải chân trang, mỗi sinh viên đánh số trang lại từ 1.
 * File chỉ dựng dữ liệu, không gọi API và không nạp font/ảnh: nơi gọi truyền logo vào.
 * Các khoảng cách (pt) được đo khớp với file mẫu.
 */

export interface TemplateMinutesMember {
  fullName: string
  academicTitle: string | null
  role: CouncilMemberRole
}

export interface TemplateMinutesData {
  councilName: string
  location: string | null
  members: TemplateMinutesMember[]
  studentName: string
  className: string | null
  topicName: string | null
  supervisorName: string | null
  slotOrder: number | null
  startTime: string // "07:30"
  endTime: string
  presentationSummary: string
  qaContent: string
  councilConclusion: string
  revisionRequired: boolean | null
  revisionRequirement: string
  score: string // đã định dạng 1 chữ số thập phân
  date: Date
}

/** Tên họ font phải trùng tên đã đăng ký với pdfmake ở nơi gọi */
export const MINUTES_PDF_FONT = 'Tinos'

const ROLE_LABEL: Record<CouncilMemberRole, string> = {
  CHAIRPERSON: 'Chủ tịch HĐ',
  SECRETARY: 'Thư ký',
  COUNCIL_MEMBER: 'Ủy viên',
}

const ROLE_ORDER: Record<CouncilMemberRole, number> = {
  CHAIRPERSON: 0,
  SECRETARY: 1,
  COUNCIL_MEMBER: 2,
}

// Khổ A4 và lề như mẫu: trên 1,27 cm, phải 2 cm, dưới 2 cm, trái 3 cm
const PAGE_MARGINS: [number, number, number, number] = [85.05, 36, 56.7, 56.7]
// Giãn dòng 1,5 của Word với Times 12pt = 20,7pt
const LINE = 20.7
// Chiều cao dòng tự nhiên của Tinos/Times cỡ 12pt
const FONT_HEIGHT_12 = 13.28
const NBSP = ' '
const STAR_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#000" d="M12 1.5l3.1 7.1 7.7.7-5.8 5.1 1.7 7.6L12 18l-6.7 4 1.7-7.6-5.8-5.1 7.7-.7z"/></svg>'

// "TS" + "Nguyễn Văn A" → "TS. Nguyễn Văn A" (giống cách ghi trong mẫu)
function nameWithTitle(member: TemplateMinutesMember | undefined): string {
  if (!member) return ''
  const title = (member.academicTitle ?? '').trim()
  if (!title) return member.fullName
  return `${title}${title.endsWith('.') ? '' : '.'} ${member.fullName}`
}

// "07:30" → "7h30"
function hourText(time: string): string {
  if (!time) return ''
  const [h, m] = time.split(':')
  return `${Number(h)}h${m ?? '00'}`
}

const pad2 = (n: number) => String(n).padStart(2, '0')

// Tách nội dung ô nhập thành từng dòng; dòng trống giữ lại thành 1 dòng cách như trong mẫu
function lines(value: string): string[] {
  const trimmed = value.replace(/\s+$/, '')
  return trimmed ? trimmed.split(/\r?\n/) : []
}

const spaces = (n: number) => NBSP.repeat(n)

function header(logo: string): Content {
  const centered = { alignment: 'center' as const, lineHeight: 1, lineHeightMode: 'fontHeight' as const }
  return {
    columns: [
      { width: 179.2, stack: [{ image: logo, width: 117.7, height: 70.8, margin: [7.35, -4.1, 0, 0] }] },
      {
        width: 275.55,
        stack: [
          { ...centered, text: 'CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', fontSize: 13, margin: [0, 3, 0, 0] },
          { ...centered, text: 'Độc lập - Tự do - Hạnh phúc', bold: true, margin: [0, 0.4, 0, 0] },
          {
            margin: [0, 0.4, 0, 0],
            columns: [
              { width: '*', text: '' },
              { ...centered, width: 'auto', text: '----------' },
              { width: 11, svg: STAR_SVG, fit: [9, 9], margin: [1, 1.6, 1, 0] },
              { ...centered, width: 'auto', text: '----------' },
              { width: '*', text: '' },
            ],
            columnGap: 0,
          },
        ],
      },
    ],
    columnGap: 0,
  }
}

function memberTable(members: TemplateMinutesMember[]): Content {
  const cell = (text: string, opts: Record<string, unknown> = {}) => ({
    text,
    lineHeight: 1,
    lineHeightMode: 'fontHeight' as const,
    ...opts,
  })
  return {
    margin: [77.1, -0.6, 0, 0],
    table: {
      // Độ rộng cột đo theo vị trí chữ trong mẫu (đã trừ lề trong 2 × 5,4pt)
      widths: [22.7, 163.3, 75.7],
      body: [
        [
          cell('STT', { bold: true, alignment: 'center' }),
          cell('Họ tên', { bold: true, alignment: 'center' }),
          cell('Nhiệm vụ', { bold: true, alignment: 'center' }),
        ],
        ...members.map((m, i) => [
          cell(String(i + 1), { alignment: 'center' }),
          cell(nameWithTitle(m)),
          cell(ROLE_LABEL[m.role], { alignment: 'center' }),
        ]),
      ],
    },
    layout: {
      hLineWidth: () => 1,
      vLineWidth: () => 1,
      paddingLeft: () => 5.4,
      paddingRight: () => 5.4,
      paddingTop: () => 0,
      paddingBottom: () => 0,
    },
  }
}

function indentedItalic(text: string, indent: number): Content[] {
  return lines(text).map((line) => ({ text: line || NBSP, italics: true, margin: [indent, 0, 0, 0] }))
}

function signature(label: string, name: string, width: number): Column {
  return {
    width,
    stack: [
      { text: label, bold: true, alignment: 'center' },
      { text: name || NBSP, bold: true, alignment: 'center', margin: [0, 3 * LINE + 2.9, 0, 0] },
    ],
  }
}

/** Biên bản của 1 sinh viên = 1 section riêng: sang trang mới và đánh số trang lại từ 1 */
function minutesSection(d: TemplateMinutesData, logo: string): ContentSection {
  const members = [...d.members].sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role])
  const chair = members.find((m) => m.role === 'CHAIRPERSON')
  const secretary = members.find((m) => m.role === 'SECRETARY')

  // Mẫu không có mục riêng cho yêu cầu chỉnh sửa: ghi thêm thành 1 ý của phần kết luận
  const conclusion =
    d.revisionRequired && d.revisionRequirement.trim()
      ? `${d.councilConclusion.replace(/\s+$/, '')}\n- Yêu cầu chỉnh sửa: ${d.revisionRequirement.trim()}`
      : d.councilConclusion

  const qaLines = lines(d.qaContent)

  // pdfmake gọi chân trang theo thứ tự trang với số trang của cả file: ghi lại trang đầu của section
  let firstPage: number | undefined
  const footer = (currentPage: number): Content => {
    if (firstPage === undefined || currentPage < firstPage) firstPage = currentPage
    return {
      text: String(currentPage - firstPage + 1),
      alignment: 'right',
      lineHeight: 1,
      lineHeightMode: 'fontHeight',
      margin: [0, -6, PAGE_MARGINS[2], 0],
    }
  }

  return {
    pageSize: 'A4',
    pageMargins: PAGE_MARGINS,
    footer,
    section: [
      header(logo),
      {
        text: 'BIÊN BẢN BẢO VỆ ĐỒ ÁN TỐT NGHIỆP',
        bold: true,
        fontSize: 16,
        lineHeight: 1,
        lineHeightMode: 'fontHeight',
        // Tiêu đề trong mẫu tràn qua lề phải 20pt để nằm trên 1 dòng
        margin: [166.25, -2.65, -20, 16.35],
      },
      {
        text: `Hôm nay, ngày${spaces(2)}${pad2(d.date.getDate())}${spaces(2)}tháng ${pad2(d.date.getMonth() + 1)} năm ${d.date.getFullYear()}`,
        bold: true,
      },
      { text: [{ text: 'Địa điểm', bold: true }, `: ${d.location ?? ''}`] },
      { text: [{ text: 'Hội đồng:', bold: true }, ` ${d.councilName} gồm:`] },
      memberTable(members),
      {
        margin: [0, 12, 0, 0],
        text: [
          { text: 'Họ tên sinh viên:', bold: true },
          spaces(3),
          { text: d.studentName, italics: true },
          spaces(14),
          { text: 'Lớp:', bold: true },
          spaces(3),
          { text: d.className ?? '', italics: true },
        ],
      },
      { text: [{ text: 'Đề tài đồ án tốt nghiệp', bold: true }, ': ', { text: d.topicName ?? '', italics: true }] },
      {
        text: [
          { text: 'Giảng viên hướng dẫn', bold: true },
          `:${spaces(2)}${d.supervisorName ? `GVHD1: ${d.supervisorName}` : ''}`,
        ],
      },
      { text: `Thứ tự bảo vệ: ${d.slotOrder ?? ''}` },
      { text: `Giờ bắt đầu: ${hourText(d.startTime)}${spaces(11)}Giờ kết thúc: ${hourText(d.endTime)}` },
      { text: 'Nội dung bảo vệ đồ án:' },
      ...indentedItalic(d.presentationSummary, 27),
      { text: 'Phần trả lời câu hỏi:', bold: true },
      // Đoạn hỏi đáp trong mẫu: giãn dòng đúng 18pt, mỗi đoạn cách nhau 6pt
      ...qaLines.map((line) => ({ text: line || NBSP, lineHeight: 1.5, lineHeightMode: 'css', margin: [0, 0.9, 0, 5.1] }) as Content),
      { text: 'Kết luận của Hội đồng:', bold: true, margin: [0, qaLines.length > 0 ? 3.2 : 0, 0, 0] },
      ...indentedItalic(conclusion, 36),
      { text: [{ text: 'Điểm đánh giá của Hội đồng', bold: true }, `:${spaces(2)}${d.score}`] },
      {
        margin: [-1.5, LINE, 0, 0],
        columns: [
          // Bảng chữ ký trong mẫu rộng 443,3pt, 2 cột 235,2 / 208,1pt
          signature('Thư ký HĐ', nameWithTitle(secretary), 235.2),
          signature('Chủ tịch HĐ', nameWithTitle(chair), 208.1),
        ],
        columnGap: 0,
      },
    ],
  }
}

/** Gộp biên bản của nhiều sinh viên thành 1 file PDF, mỗi sinh viên bắt đầu ở trang mới */
export function buildMinutesPdfDefinition(
  title: string,
  entries: TemplateMinutesData[],
  logo: string,
): TDocumentDefinitions {
  return {
    info: { title },
    pageSize: 'A4',
    pageMargins: PAGE_MARGINS,
    defaultStyle: {
      font: MINUTES_PDF_FONT,
      fontSize: 12,
      // Như Word: phần giãn thêm nằm dưới chữ (chiều cao tự nhiên của font 12pt là 13,28pt)
      lineHeight: LINE / FONT_HEIGHT_12,
      lineHeightMode: 'fontHeight',
    },
    content: entries.map((d) => minutesSection(d, logo)),
  }
}
