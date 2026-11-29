import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DeviationTrialDialog } from '@/features/lecturer/defense_management/components/DeviationTrialDialog'
import { ApiError } from '@/shared/types'
import { ScoreCell } from '@/features/lecturer/defense_management/components/DefenseScoreBoardCard'
import type {
  DefenseScoreBoard,
  DefenseScoreEntry,
  DefenseScoreTrialRequest,
} from '@/features/lecturer/defense_management/types'

const api = vi.hoisted(() => ({
  getGraderSheet: vi.fn(),
  trialScore: vi.fn(),
  saveCouncilEvaluation: vi.fn(),
}))
vi.mock('@/features/lecturer/defense_management/services/defenseEvaluation.service', () => ({
  defenseEvaluationService: api,
}))

const entry: DefenseScoreEntry = {
  teacherName: 'Giảng viên C',
  status: 'SUBMITTED',
  score: 6.5,
  deviated: true,
  deviation: 1.6,
}

const board = { version: 1, councilScore: 7.7, finalScore: 7.9, result: 'PASSED' } as DefenseScoreBoard

const sheet = (trialInput: unknown = {
  advisorScores: [8],
  examinerScores: [7, 9],
  councilScores: [8.45, 6.5, 8.2],
  targetIndex: 1,
}) => ({
  teacherName: 'Giảng viên C',
  studentName: 'Đào Minh Khánh',
  totalScore: 6.5,
  trialInput,
  groups: [
    {
      groupPublicId: 'g',
      name: 'Chất lượng',
      criteria: [
        { criteriaPublicId: 'c1', name: 'Nội dung', weight: 50, score: 6.5 },
        { criteriaPublicId: 'c2', name: 'Trình bày', weight: 50, score: 6.5 },
      ],
    },
  ],
})

const trialResult = (request: DefenseScoreTrialRequest) => {
  const mine = request.councilScores[1]
  const toEntry = (score: number) => ({ score, deviated: false, deviation: 0.2 })
  return {
    advisors: request.advisorScores.map(toEntry),
    examiners: request.examinerScores.map(toEntry),
    council: request.councilScores.map(toEntry),
    advisorScore: 8,
    examinerScore: 8,
    councilScore: mine > 7 ? 8.2 : 7.7,
    finalScore: mine > 7 ? 8.1 : 7.9,
    result: 'PASSED',
    hasDeviation: false,
  }
}

const open = (onClose = vi.fn(), onStale = vi.fn()) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const ui = (currentBoard: DefenseScoreBoard, currentEntry: DefenseScoreEntry | undefined = entry) => (
    <QueryClientProvider client={client}>
      <DeviationTrialDialog
        target={{
          defenseAssignmentPublicId: 'a',
          group: 'COUNCIL',
          graderPublicId: 'teacher-c',
          teacherName: 'Giảng viên C',
          roleLabel: 'Ủy viên',
        }}
        board={currentBoard}
        entry={currentEntry}
        onStale={onStale}
        onClose={onClose}
      />
    </QueryClientProvider>
  )
  const view = render(ui(board))
  return {
    ...view,
    /** Giả lập bảng điểm trực tiếp đẩy phiên bản mới */
    updateBoard: (version: number, currentEntry?: DefenseScoreEntry) =>
      view.rerender(ui({ ...board, version }, currentEntry ?? entry)),
  }
}

const row = (label: string) =>
  within(screen.getByRole('table', { name: 'So sánh kết quả' })).getByRole('row', {
    name: new RegExp(`^${label}`),
  })

beforeEach(() => {
  api.getGraderSheet.mockReset().mockResolvedValue(sheet())
  api.trialScore.mockReset().mockImplementation((_id: string, r: DefenseScoreTrialRequest) =>
    Promise.resolve(trialResult(r)),
  )
})

describe('ScoreCell', () => {
  it('chỉ ô điểm lệch mới bấm được', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    const { rerender } = render(<ScoreCell entry={{ ...entry, deviated: false }} onOpenDeviation={onOpen} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()

    rerender(<ScoreCell entry={entry} onOpenDeviation={onOpen} />)
    await user.click(screen.getByRole('button', { name: 'Xem thử điểm lệch 6.5 của Giảng viên C' }))
    expect(onOpen).toHaveBeenCalled()

    rerender(<ScoreCell entry={entry} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('DeviationTrialDialog', () => {
  it('sửa điểm chỉ thay điểm của người này, hiện trước và sau, không có nút Lưu', async () => {
    const user = userEvent.setup()
    open()
    const input = await screen.findByLabelText('Điểm thử Nội dung')
    expect(screen.getByText(/Chế độ xem thử – không lưu/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Lưu/ })).not.toBeInTheDocument()
    expect(api.getGraderSheet).toHaveBeenCalledWith('a', 'COUNCIL', 'teacher-c')

    await user.clear(input)
    await user.type(input, '9')

    await waitFor(() => expect(row('Điểm tổng kết')).toHaveTextContent('7.98.1'))
    expect(row('Tổng điểm phiếu')).toHaveTextContent('6.57.8') // (9 + 6.5) / 2 = 7.75
    expect(api.trialScore).toHaveBeenLastCalledWith('a', {
      advisorScores: [8],
      examinerScores: [7, 9],
      councilScores: [8.45, 7.75, 8.2],
    })
    expect(api.saveCouncilEvaluation).not.toHaveBeenCalled()
  })

  it('điểm sai thì báo lỗi và không gọi API tính thử với giá trị đó', async () => {
    const user = userEvent.setup()
    open()
    const input = await screen.findByLabelText('Điểm thử Nội dung')
    await waitFor(() => expect(api.trialScore).toHaveBeenCalledTimes(1))

    await user.clear(input)
    await user.type(input, '11')

    expect(screen.getByRole('alert')).toHaveTextContent('Mỗi điểm phải từ 0 đến 10')
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(api.trialScore).toHaveBeenCalledTimes(1)
  })

  it('về điểm hiện tại, và mở lại thì là điểm thật', async () => {
    const user = userEvent.setup()
    const first = open()
    const input = await screen.findByLabelText('Điểm thử Nội dung')
    await user.clear(input)
    await user.type(input, '9')

    await user.click(screen.getByRole('button', { name: /Về điểm hiện tại/ }))
    expect(input).toHaveValue('6.5')

    await user.clear(input)
    await user.type(input, '2')
    first.unmount()
    open()
    expect(await screen.findByLabelText('Điểm thử Nội dung')).toHaveValue('6.5')
  })

  it('V3: người chấm nộp lại khi popup đang mở thì nạp điểm mới và báo đã cập nhật', async () => {
    const user = userEvent.setup()
    const view = open()
    const input = await screen.findByLabelText('Điểm thử Nội dung')
    await user.clear(input)
    await user.type(input, '9')
    expect(screen.queryByText(/Phiếu vừa được cập nhật/)).not.toBeInTheDocument()

    const resubmitted = sheet()
    resubmitted.totalScore = 8
    resubmitted.groups[0].criteria.forEach((c) => (c.score = 8))
    api.getGraderSheet.mockResolvedValue(resubmitted)
    view.updateBoard(2)

    expect(await screen.findByText(/Phiếu vừa được cập nhật/)).toBeInTheDocument()
    expect(screen.getByLabelText('Điểm thử Nội dung')).toHaveValue('8')
    expect(screen.getByLabelText('Điểm thử Trình bày')).toHaveValue('8')
  })

  it('V3: bảng điểm đổi nhưng phiếu này không đổi thì giữ giá trị đang xem thử', async () => {
    const user = userEvent.setup()
    const view = open()
    const input = await screen.findByLabelText('Điểm thử Nội dung')
    await user.clear(input)
    await user.type(input, '9')

    view.updateBoard(2)
    await waitFor(() => expect(api.getGraderSheet).toHaveBeenCalledTimes(2))
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(screen.getByLabelText('Điểm thử Nội dung')).toHaveValue('9')
    expect(screen.queryByText(/Phiếu vừa được cập nhật/)).not.toBeInTheDocument()
  })

  it('V8: người chấm không còn trong danh sách thì không hiện phiếu nào và yêu cầu tải lại bảng', async () => {
    api.getGraderSheet.mockRejectedValue(new ApiError('Không tìm thấy', 3208, 404))
    const onStale = vi.fn()
    open(vi.fn(), onStale)

    expect(await screen.findByText(/Danh sách chấm đã thay đổi/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Điểm thử Nội dung')).not.toBeInTheDocument()
    expect(onStale).toHaveBeenCalled()
  })

  it('chưa đủ điểm thì nêu lý do và không gọi tính thử', async () => {
    api.getGraderSheet.mockResolvedValue(sheet(null))
    open()

    expect(await screen.findByText(/Chưa đủ điểm để tính thử/)).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(api.trialScore).not.toHaveBeenCalled()
  })
})
