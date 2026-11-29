import React, { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { isApiError } from '@/shared/types'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Skeleton,
} from '@/shared/components/ui'
import { useDefenseGraderSheet, useDefenseScoreTrialPreview } from '../hooks/useDefenseEvaluation'
import { weightedTotal } from '../utils/reviewEligibility'
import type {
  DefenseGraderSheet,
  DefenseScoreBoard,
  DefenseScoreEntry,
  DefenseScoreGroup,
  DefenseScoreTrialRequest,
  DefenseScoreTrialResult,
} from '../types'

const SCORE_REGEX = /^(10(\.0)?|[0-9](\.[0-9])?)$/
const TRIAL_DELAY_MS = 300

export interface DeviationTarget {
  defenseAssignmentPublicId: string
  group: DefenseScoreGroup
  /** Mã giảng viên chấm (không dựa vào vị trí trên bảng) */
  graderPublicId: string
  teacherName: string
  roleLabel: string
}

// Mã lỗi BE: người chấm không còn trong bảng điểm hoặc chưa nộp phiếu
const GRADER_SHEET_NOT_FOUND = 3208

interface DeviationTrialDialogProps {
  target: DeviationTarget
  /** Bảng điểm thật hiện tại của sinh viên (giá trị "trước") */
  board: DefenseScoreBoard
  /** undefined: người chấm không còn trong bảng điểm hiện tại */
  entry: DefenseScoreEntry | undefined
  /** Danh sách chấm đã đổi: nơi gọi tải lại bảng điểm */
  onStale?: () => void
  onClose: () => void
}

/**
 * Xem thử khi điểm lệch: sửa điểm từng tiêu chí của đúng người chấm để xem kết quả thay đổi ra sao.
 * KHÔNG lưu: đóng popup là bỏ hết giá trị đã sửa.
 */
export const DeviationTrialDialog: React.FC<DeviationTrialDialogProps> = ({
  target,
  board,
  entry,
  onStale,
  onClose,
}) => {
  const sheet = useDefenseGraderSheet(target, board.version)

  const isGraderGone = isApiError(sheet.error) && sheet.error.code === GRADER_SHEET_NOT_FOUND
  useEffect(() => {
    if (isGraderGone) onStale?.()
    // onStale đổi mỗi lần render ở nơi gọi, chỉ cần gọi khi trạng thái lỗi đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGraderGone])

  // Điểm trên phiếu thật đổi thì nạp lại ô nhập, tránh coi điểm cũ là giá trị người xem tự sửa
  const signature = sheet.data
    ? JSON.stringify([
        sheet.data.totalScore,
        sheet.data.groups.flatMap((g) => g.criteria.map((c) => [c.criteriaPublicId, c.score, c.weight])),
      ])
    : ''
  const [version, setVersion] = useState({ signature: '', isUpdated: false })
  if (signature && signature !== version.signature) {
    setVersion({ signature, isUpdated: version.signature !== '' })
  }
  const canShowSheet = Boolean(sheet.data && entry) && !sheet.isError

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {target.roleLabel} — {target.teacherName}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            {sheet.data ? `Phiếu chấm sinh viên ${sheet.data.studentName}` : 'Phiếu chấm đã nộp'}
          </DialogDescription>
        </DialogHeader>

        <p className="text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Chế độ xem thử – không lưu. Muốn đổi điểm thật, người chấm tự sửa và nộp lại phiếu của mình.
        </p>

        {version.isUpdated && canShowSheet && (
          <p role="status" className="text-xs font-bold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
            Phiếu vừa được cập nhật. Các giá trị xem thử đã được đặt lại theo điểm mới.
          </p>
        )}

        {sheet.isPending && <Skeleton className="h-48 w-full rounded-xl" />}
        {sheet.isError && (
          <p role="alert" className="text-sm font-semibold text-[#DC2626]">
            {isGraderGone
              ? 'Danh sách chấm đã thay đổi hoặc phiếu không còn ở trạng thái đã nộp. Hãy đóng và kiểm tra lại bảng điểm.'
              : isApiError(sheet.error)
                ? sheet.error.message
                : 'Không tải được phiếu chấm.'}
          </p>
        )}
        {!entry && !sheet.isError && (
          <p role="alert" className="text-sm font-semibold text-[#DC2626]">
            Người chấm này không còn trong bảng điểm hiện tại. Hãy đóng và kiểm tra lại bảng điểm.
          </p>
        )}
        {canShowSheet && sheet.data && entry ? (
          <TrialForm
            key={signature}
            defenseAssignmentPublicId={target.defenseAssignmentPublicId}
            group={target.group}
            sheet={sheet.data}
            board={board}
            entry={entry}
            onClose={onClose}
          />
        ) : (
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Đóng
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

const TRIAL_LIST: Record<DefenseScoreGroup, 'advisorScores' | 'examinerScores' | 'councilScores'> = {
  ADVISOR: 'advisorScores',
  EXAMINER: 'examinerScores',
  COUNCIL: 'councilScores',
}

const RESULT_TEXT: Record<string, string> = { PASSED: 'Đạt', FAILED: 'Không đạt', PENDING: '—' }

const score1 = (value: number | null | undefined) => (typeof value === 'number' ? value.toFixed(1) : '—')

interface TrialFormProps {
  defenseAssignmentPublicId: string
  group: DefenseScoreGroup
  sheet: DefenseGraderSheet
  board: DefenseScoreBoard
  entry: DefenseScoreEntry
  onClose: () => void
}

const TrialForm: React.FC<TrialFormProps> = ({
  defenseAssignmentPublicId,
  group,
  sheet,
  board,
  entry,
  onClose,
}) => {
  const criteria = sheet.groups.flatMap((g) => g.criteria)
  const original = () =>
    Object.fromEntries(criteria.map((c) => [c.criteriaPublicId, c.score === null ? '' : String(c.score)]))
  const [values, setValues] = useState<Record<string, string>>(original)

  const trimmed = (id: string) => (values[id] ?? '').replace(',', '.').trim()
  const isValid = criteria.every((c) => SCORE_REGEX.test(trimmed(c.criteriaPublicId)))
  const items = isValid
    ? criteria.map((c) => ({ score: Number(trimmed(c.criteriaPublicId)), weight: c.weight }))
    : []
  const isEdited = criteria.some((c) => values[c.criteriaPublicId] !== original()[c.criteriaPublicId])

  // Tổng chưa làm tròn gửi lên BE (tính bằng số nguyên để không lệch ở các mốc làm tròn)
  const rawTotal = !isEdited
    ? sheet.totalScore
    : items.reduce((sum, i) => sum + Math.round(i.score * 10) * Math.round(i.weight * 100), 0) / 100000

  // Bộ điểm thật, chỉ thay điểm của người đang xem
  let request: DefenseScoreTrialRequest | null = null
  if (isValid && sheet.trialInput) {
    const { targetIndex, advisorScores, examinerScores, councilScores } = sheet.trialInput
    request = { advisorScores, examinerScores, councilScores }
    const key = TRIAL_LIST[group]
    request[key] = request[key].map((value, i) => (i === targetIndex ? rawTotal : value))
  }
  const requestKey = request ? JSON.stringify(request) : ''

  // Chờ người dùng ngừng gõ rồi mới gọi API tính thử
  const [debouncedKey, setDebouncedKey] = useState(requestKey)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKey(requestKey), TRIAL_DELAY_MS)
    return () => clearTimeout(timer)
  }, [requestKey])

  const trial = useDefenseScoreTrialPreview(defenseAssignmentPublicId, debouncedKey)
  // Chỉ hiện kết quả khi khớp đúng giá trị đang nhập
  const result: DefenseScoreTrialResult | undefined =
    requestKey && requestKey === debouncedKey ? trial.data : undefined
  const targetIndex = sheet.trialInput?.targetIndex ?? 0
  const trialEntry =
    result?.[group === 'ADVISOR' ? 'advisors' : group === 'EXAMINER' ? 'examiners' : 'council']?.[targetIndex]

  const comparison: Array<[string, string, string]> = [
    ['Tổng điểm phiếu', score1(entry.score), isValid ? weightedTotal(items).toFixed(1) : '—'],
    ['Điểm TB Hội đồng', score1(board.councilScore), score1(result?.councilScore)],
    ['Điểm tổng kết', score1(board.finalScore), score1(result?.finalScore)],
    ['Kết quả', RESULT_TEXT[board.result ?? 'PENDING'], result ? RESULT_TEXT[result.result] : '—'],
    [
      'Độ lệch của người này',
      entry.deviation !== undefined ? entry.deviation.toFixed(2) : '—',
      trialEntry?.deviation != null
        ? `${trialEntry.deviation.toFixed(2)}${trialEntry.deviated ? ' (vẫn lệch)' : ' (hết lệch)'}`
        : '—',
    ],
  ]

  return (
    <div className="space-y-3">
      <div className="border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-[11px] font-bold text-slate-500">
            <tr>
              <th className="py-2 px-3 text-left">Tiêu chí</th>
              <th className="py-2 px-2 w-20 text-center">Trọng số</th>
              <th className="py-2 px-3 w-28 text-center">Điểm (0–10)</th>
            </tr>
          </thead>
          <tbody>
            {sheet.groups.map((g) => (
              <React.Fragment key={g.groupPublicId}>
                <tr className="bg-slate-100/70">
                  <td colSpan={3} className="py-1.5 px-3 font-bold text-slate-800">
                    {g.name}
                  </td>
                </tr>
                {g.criteria.map((c) => {
                  const invalid = !SCORE_REGEX.test(trimmed(c.criteriaPublicId))
                  return (
                    <tr key={c.criteriaPublicId} className="border-t border-slate-100">
                      <td className="py-2 px-3 text-slate-800">{c.name}</td>
                      <td className="py-2 px-2 text-center text-slate-500">{c.weight}%</td>
                      <td className="py-2 px-3 text-center">
                        <input
                          aria-label={`Điểm thử ${c.name}`}
                          aria-invalid={invalid}
                          inputMode="decimal"
                          value={values[c.criteriaPublicId] ?? ''}
                          onChange={(e) =>
                            setValues((v) => ({ ...v, [c.criteriaPublicId]: e.target.value }))
                          }
                          className={`w-16 text-center font-bold py-1 rounded-lg border ${
                            invalid ? 'border-[#DC2626] text-[#DC2626] bg-rose-50' : 'border-slate-200'
                          }`}
                        />
                      </td>
                    </tr>
                  )
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {!isValid && (
        <p role="alert" className="text-xs font-bold text-[#DC2626]">
          Mỗi điểm phải từ 0 đến 10, tối đa 1 chữ số thập phân.
        </p>
      )}
      {!sheet.trialInput && (
        <p className="text-xs font-semibold text-amber-800">
          Chưa đủ điểm để tính thử (cần điểm của mọi GVHD, 2 GVPB và ít nhất 3 thành viên Hội đồng). Bạn chỉ xem
          được tổng điểm phiếu.
        </p>
      )}
      {trial.isError && result === undefined && requestKey === debouncedKey && (
        <p role="alert" className="text-xs font-bold text-[#DC2626]">
          {isApiError(trial.error) ? trial.error.message : 'Không tính thử được điểm, vui lòng thử lại.'}
        </p>
      )}

      <table className="w-full text-xs border border-slate-200 rounded-xl" aria-label="So sánh kết quả">
        <thead className="bg-blue-50/60 text-[11px] font-bold text-slate-600">
          <tr>
            <th className="py-2 px-3 text-left">Kết quả</th>
            <th className="py-2 px-3 w-32 text-center">Hiện tại</th>
            <th className="py-2 px-3 w-32 text-center">Xem thử</th>
          </tr>
        </thead>
        <tbody>
          {comparison.map(([label, before, after]) => (
            <tr key={label} className="border-t border-slate-100">
              <th scope="row" className="py-1.5 px-3 text-left font-medium text-slate-700">
                {label}
              </th>
              <td className="py-1.5 px-3 text-center text-slate-500">{before}</td>
              <td className="py-1.5 px-3 text-center font-bold text-[#1565C0]">{after}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={() => setValues(original())}
          className="inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Về điểm hiện tại
        </Button>
        <Button type="button" onClick={onClose}>
          Đóng
        </Button>
      </DialogFooter>
    </div>
  )
}

export default DeviationTrialDialog
