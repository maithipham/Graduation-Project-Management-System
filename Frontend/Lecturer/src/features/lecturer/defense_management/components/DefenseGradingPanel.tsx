import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FileEdit,
  FileSignature,
  FileText,
  Lock,
  Save,
} from 'lucide-react'
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Skeleton,
} from '@/shared/components/ui'
import { formatDate } from '@/shared/utils'
import {
  useCouncilEvaluation,
  useCouncilGradingBoard,
  useDefenseScoreBoard,
  useDefenseScoreRealtime,
  useSaveCouncilEvaluation,
} from '../hooks/useDefenseEvaluation'
import type {
  CouncilEvaluation,
  CouncilGradingBoard,
  CouncilGradingItem,
  CouncilMember,
  DefenseScoreBoard,
} from '../types'
import { defenseEvaluationService } from '../services/defenseEvaluation.service'
import { RubricSheetExportActions } from './RubricSheetExportActions'
import { RubricScoreTable } from './RubricScoreTable'
import { StudentMinutesDialog } from './StudentMinutesDialog'
import {
  SheetStatusBadge,
  ShiftBadge,
  StudentListBody,
  StudentListCard,
  StudentListFilter,
} from './StudentListPanel'
import { matchesStudentSearch } from '../utils/scoreFormat'

interface DefenseGradingPanelProps {
  councilPublicId: string
  members: CouncilMember[]
}

type GradingFilter = 'all' | 'ungraded' | 'graded'

const SCORE_REGEX = /^(10(\.0)?|[0-9](\.[0-9])?)$/
const OUTLIER_DEVIATION = 1.5

const ROLE_LABEL: Record<CouncilMember['role'], string> = {
  CHAIRPERSON: 'Chủ tịch',
  SECRETARY: 'Thư ký',
  COUNCIL_MEMBER: 'Ủy viên',
}

/**
 * BƯỚC 14 – Pha 1: Thành viên Hội đồng chấm phiếu COUNCIL theo Rubric của học kỳ.
 * Cột trái: danh sách sinh viên + trạng thái phiếu của tôi; cột phải: phiếu chấm + bảng điểm realtime.
 */
export const DefenseGradingPanel: React.FC<DefenseGradingPanelProps> = ({
  councilPublicId,
  members,
}) => {
  const { data: board, isPending, isError } = useCouncilGradingBoard(councilPublicId)
  const [filter, setFilter] = useState<GradingFilter>('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [minutesTarget, setMinutesTarget] = useState<string | null>(null)

  const students = useMemo(() => board?.students ?? [], [board])
  const isGraded = (s: CouncilGradingItem) => s.mySheetStatus === 'SUBMITTED'
  const filtered = students.filter(
    (s) =>
      (filter === 'graded' ? isGraded(s) : filter === 'ungraded' ? !isGraded(s) : true) &&
      matchesStudentSearch(search, s),
  )
  const active =
    students.find((s) => s.defenseAssignmentPublicId === selectedId) ?? filtered[0] ?? students[0]

  // Bảng điểm realtime của sinh viên đang chấm
  const activeIds = useMemo(
    () => (active ? [active.defenseAssignmentPublicId] : []),
    [active],
  )
  useDefenseScoreRealtime(activeIds, Boolean(board?.canViewAllScores))

  if (isPending) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="lg:col-span-4 h-[560px] rounded-2xl" />
        <Skeleton className="lg:col-span-8 h-[560px] rounded-2xl" />
      </div>
    )
  }
  if (isError || !board) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-6 rounded-2xl">
        Không tải được danh sách chấm điểm hoặc vai trò của bạn trong Hội đồng không có quyền chấm điểm.
      </div>
    )
  }

  const countGraded = students.filter(isGraded).length

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-0">
      {/* CỘT TRÁI: Lọc & danh sách sinh viên (dùng chung kiểu với tab Phản biện / Lịch bảo vệ).
          Màn lớn: cột trái dính theo khung nhìn (header 64px + lề 24px), cao bằng màn hình,
          danh sách cuộn bên trong nên khối Biên bản luôn nằm ở đáy, không chạy theo khi cuộn phiếu chấm. */}
      <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl shadow-xs flex flex-col overflow-hidden min-h-[580px] lg:min-h-0 lg:sticky lg:top-[88px] lg:self-start lg:h-[calc(100vh-112px)]">
        <StudentListFilter<GradingFilter>
          options={[
            { value: 'all', label: 'Tất cả', count: students.length },
            { value: 'ungraded', label: 'Chưa chấm', count: students.length - countGraded },
            { value: 'graded', label: 'Đã chấm', count: countGraded },
          ]}
          value={filter}
          onChange={setFilter}
          search={search}
          onSearchChange={setSearch}
        />

        <StudentListBody
          isEmpty={filtered.length === 0}
          emptyText={
            students.length === 0
              ? 'Hội đồng chưa có sinh viên đạt phản biện để chấm bảo vệ.'
              : 'Không tìm thấy sinh viên nào phù hợp.'
          }
        >
          {filtered.map((sv) => (
            <StudentListCard
              key={sv.defenseAssignmentPublicId}
              studentName={sv.studentName}
              studentCode={sv.studentCode}
              meta={board.councilCode}
              topicName={sv.topicName}
              selected={sv.defenseAssignmentPublicId === active?.defenseAssignmentPublicId}
              onClick={() => setSelectedId(sv.defenseAssignmentPublicId)}
              badge={<SheetStatusBadge status={sv.mySheetStatus} score={sv.myScore} />}
              footer={
                <>
                  <span className="text-slate-500 truncate">
                    GVHD: <b className="text-slate-700">{sv.supervisorName || '—'}</b>
                  </span>
                  <ShiftBadge label={sv.slotOrder !== null ? `Ca ${sv.slotOrder}` : null} />
                </>
              }
            />
          ))}
        </StudentListBody>

        {/* Biên bản: Thư ký nộp */}
        <div className="p-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-1.5 text-slate-600">
            <FileSignature className="w-4 h-4 text-[#1565C0]" />
            <span>
              Biên bản: <b>{active?.minutesStatus === 'FINALIZED' ? 'Đã nộp' : 'Thư ký nộp'}</b>
            </span>
          </div>
          {board.canViewMinutes && active && (
            <button
              type="button"
              onClick={() => setMinutesTarget(active.defenseAssignmentPublicId)}
              className="h-7.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-[11.5px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs"
            >
              <FileEdit className="w-3.5 h-3.5 text-[#1565C0]" />
              <span>
                {board.canEditMinutes && active.minutesStatus !== 'FINALIZED'
                  ? 'Lập & Nộp biên bản'
                  : 'Xem biên bản'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* CỘT PHẢI: Phiếu chấm Rubric */}
      <div className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl shadow-xs flex flex-col overflow-hidden min-h-[580px]">
        {!active ? (
          <div className="p-12 text-center text-slate-400 text-sm">Vui lòng chọn sinh viên để tiến hành chấm điểm.</div>
        ) : (
          <EvaluationSection key={active.defenseAssignmentPublicId} board={board} item={active} />
        )}
      </div>

      <StudentMinutesDialog
        defenseAssignmentPublicId={minutesTarget}
        members={members}
        onClose={() => setMinutesTarget(null)}
      />
    </div>
  )
}

const EvaluationSection: React.FC<{ board: CouncilGradingBoard; item: CouncilGradingItem }> = ({
  board,
  item,
}) => {
  const { data: evaluation, isPending, isError } = useCouncilEvaluation(item.defenseAssignmentPublicId)
  const { data: scoreBoard } = useDefenseScoreBoard(item.defenseAssignmentPublicId)

  if (isPending) {
    return (
      <div className="p-6 space-y-3">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }
  if (isError || !evaluation) {
    return (
      <div className="m-6 bg-rose-50 border border-rose-200 text-rose-700 text-xs p-4 rounded-xl">
        Không tải được phiếu chấm. Học kỳ có thể chưa cấu hình Rubric phiếu Hội đồng.
      </div>
    )
  }
  return (
    <EvaluationForm
      // Phiếu thay đổi trên server → khởi tạo lại form
      key={`${evaluation.sheet.sheetPublicId ?? 'new'}-${evaluation.sheet.updatedAt ?? ''}-${evaluation.sheet.status ?? ''}`}
      board={board}
      item={item}
      evaluation={evaluation}
      scoreBoard={scoreBoard}
    />
  )
}

interface EvaluationFormProps {
  board: CouncilGradingBoard
  item: CouncilGradingItem
  evaluation: CouncilEvaluation
  scoreBoard: DefenseScoreBoard | undefined
}

// Điểm tham chiếu để cảnh báo điểm lệch (chỉ cảnh báo, không bắt buộc lý do):
// TB các thành viên khác đã nộp; chưa ai nộp thì TB 2 GVPB. Ủy viên chưa đủ 5/5 không thấy điểm → không cảnh báo.
function outlierReference(board: DefenseScoreBoard | undefined): { avg: number; title: string } | null {
  if (!board || board.scoreHidden) return null
  const others = board.council
    .filter((e) => !e.mine && e.status === 'SUBMITTED' && typeof e.score === 'number')
    .map((e) => e.score as number)
  if (others.length > 0) {
    return {
      avg: others.reduce((a, b) => a + b, 0) / others.length,
      title: `Điểm trung bình ${others.length} thành viên khác trong Hội đồng đã chấm`,
    }
  }
  const examiners = board.examiners
    .filter((e) => typeof e.score === 'number')
    .map((e) => e.score as number)
  if (examiners.length > 0) {
    return {
      avg: examiners.reduce((a, b) => a + b, 0) / examiners.length,
      title: 'Điểm trung bình của Giảng viên phản biện',
    }
  }
  return null
}

const EvaluationForm: React.FC<EvaluationFormProps> = ({ board, item, evaluation, scoreBoard }) => {
  const saveMutation = useSaveCouncilEvaluation(item.defenseAssignmentPublicId)
  const locked = !evaluation.editable || !evaluation.gradingOpen
  const criteria = evaluation.sheet.groups.flatMap((g) => g.criteria)

  const [scores, setScores] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      criteria.map((c) => [c.criteriaPublicId, c.score !== null && c.score !== undefined ? String(c.score) : '']),
    ),
  )
  const [comment, setComment] = useState(evaluation.sheet.generalComment ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [commentError, setCommentError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  // Tổng điểm tạm tính = Σ điểm × trọng số / 100 (giống BE), làm tròn 1 chữ số
  const total = useMemo(() => {
    let sum = 0
    criteria.forEach((c) => {
      const v = Number(scores[c.criteriaPublicId])
      if (scores[c.criteriaPublicId] !== '' && !Number.isNaN(v)) sum += (v * c.weight) / 100
    })
    return Math.round(sum * 10) / 10
  }, [criteria, scores])
  const hasAnyScore = criteria.some((c) => (scores[c.criteriaPublicId] ?? '').trim() !== '')
  const rubricGroups = useMemo(
    () =>
      evaluation.sheet.groups.map((g) => ({
        id: g.groupPublicId,
        name: g.name,
        criteria: g.criteria.map((c) => ({ id: c.criteriaPublicId, name: c.name, weight: c.weight })),
      })),
    [evaluation.sheet.groups],
  )

  const validate = (submit: boolean): boolean => {
    const next: Record<string, string> = {}
    criteria.forEach((c) => {
      const v = scores[c.criteriaPublicId]?.trim() ?? ''
      if (v === '') {
        if (submit) next[c.criteriaPublicId] = 'Bắt buộc'
      } else if (!SCORE_REGEX.test(v)) {
        next[c.criteriaPublicId] = '0–10, 1 số lẻ'
      }
    })
    setErrors(next)
    const missingComment = submit && !comment.trim()
    setCommentError(missingComment ? 'Vui lòng nhập nhận xét đánh giá đồ án trước khi gửi điểm' : null)
    return Object.keys(next).length === 0 && !missingComment
  }

  const save = (submit: boolean) => {
    saveMutation.mutate(
      {
        criteriaScores: criteria.map((c) => {
          const v = scores[c.criteriaPublicId]?.trim()
          return { criteriaPublicId: c.criteriaPublicId, score: v ? Number(v) : null }
        }),
        generalComment: comment.trim() || null,
        submit,
      },
      { onSettled: () => setConfirmOpen(false) },
    )
  }

  const reference = outlierReference(scoreBoard)
  const deviation = reference ? Math.abs(total - reference.avg) : 0
  const isOutlier = reference !== null && deviation >= OUTLIER_DEVIATION

  return (
    <>
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
        <h3 className="text-[13.5px] font-black uppercase text-[#0D47A1] tracking-wide">
          RUBRIC ĐÁNH GIÁ ĐỒ ÁN TỐT NGHIỆP DÀNH CHO THÀNH VIÊN HỘI ĐỒNG
        </h3>
        <button
          type="button"
          disabled={!item.reportFileUrl}
          onClick={() => item.reportFileUrl && window.open(item.reportFileUrl, '_blank', 'noopener')}
          title={item.reportFileUrl ? 'Mở báo cáo toàn văn của sinh viên' : 'Sinh viên chưa có báo cáo Final'}
          className="h-8.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileText className="w-4 h-4 text-[#1565C0]" />
          <span>Báo cáo sinh viên</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {locked && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-start gap-2">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {!evaluation.editable
                ? 'Sinh viên đã hoàn tất bảo vệ hoặc không còn ở trạng thái được Hội đồng chấm điểm – phiếu chỉ xem.'
                : evaluation.gradingStartAt
                  ? `Chưa đến giờ bắt đầu ca bảo vệ – cả ca mở chấm từ ${formatDate(evaluation.gradingStartAt, 'full')} đến khi Chủ tịch / Thư ký hoàn tất bảo vệ.`
                  : 'Sinh viên chưa thuộc ca bảo vệ nào – chưa thể chấm điểm.'}
            </span>
          </div>
        )}

        <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed border-b border-slate-100 pb-4">
          <div>
            <b>Họ và tên cán bộ chấm:</b> {board.myName} ({ROLE_LABEL[board.myRole]})
          </div>
          <div>
            <b>Đơn vị công tác:</b> {board.majorName} – Trường Đại học Thủy lợi
          </div>
          <div>
            <b>Họ và tên sinh viên:</b> <span className="font-bold text-slate-900">{item.studentName}</span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <div>
              <b>Mã sinh viên:</b> <span className="font-mono">{item.studentCode}</span>
            </div>
            <div>
              <b>Ngành học:</b> {board.majorName}
            </div>
            <div>
              <b>Lớp:</b> {item.className || '—'}
            </div>
          </div>
          <div>
            <b>Tên đề tài:</b> <span className="font-bold text-slate-900">{item.topicName || '—'}</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-900">
            Nhận xét: <span className="text-rose-600 font-extrabold">*</span>
          </label>
          <div className="text-[11.5px] text-slate-400 italic">
            Nêu rõ ưu, nhược điểm và những nội dung cần chỉnh sửa trong đồ án, câu hỏi (nếu có).
          </div>
          <textarea
            rows={3}
            disabled={locked}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className={`w-full p-3 rounded-xl border text-xs text-slate-800 outline-none focus:border-[#1565C0] bg-white disabled:bg-slate-50 ${
              commentError ? 'border-[#DC2626]' : 'border-slate-300'
            }`}
          />
          {commentError && <p className="text-xs font-bold text-[#DC2626]">{commentError}</p>}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="font-bold text-xs text-slate-900">
              Bảng tiêu chí đánh giá <span className="text-rose-600 font-extrabold">*</span>
            </div>
            <div className="text-[11.5px] text-slate-400">Nhập điểm đánh giá theo thang 10</div>
          </div>
          <RubricScoreTable
            groups={rubricGroups}
            values={scores}
            onChange={(id, value) => setScores((prev) => ({ ...prev, [id]: value }))}
            disabled={locked}
            errors={errors}
            total={hasAnyScore ? total : null}
          />
        </div>
      </div>

      <div className="px-6 py-3.5 border-t border-slate-200 flex items-center justify-between gap-4 shrink-0">
        <div>
          {evaluation.sheet.status && (
            <div className="text-[11px] text-slate-500">
              {evaluation.sheet.status === 'SUBMITTED'
                ? `Đã gửi chính thức${evaluation.sheet.submittedAt ? ` lúc ${formatDate(evaluation.sheet.submittedAt, 'full')}` : ''}`
                : 'Đang lưu nháp'}
            </div>
          )}
          <RubricSheetExportActions
            className="mt-2"
            download={() => defenseEvaluationService.exportCouncilEvaluation(evaluation.defenseAssignmentPublicId)}
            savedFileUrl={evaluation.sheet.sheetFileUrl}
            savedFileName={evaluation.sheet.sheetFileName}
          />
        </div>
        {!locked && (
          <div className="flex items-center gap-2.5">
            {/* Phiếu đã nộp không quay về nháp, chỉ nộp lại */}
            {evaluation.sheet.status !== 'SUBMITTED' && (
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => validate(false) && save(false)}
                className="h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Save className="w-4 h-4 text-slate-500" />
                <span>{saveMutation.isPending ? 'Đang lưu...' : 'Lưu nháp'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => validate(true) && setConfirmOpen(true)}
              className="h-10 px-5 rounded-xl bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Lưu & Gửi điểm chính thức</span>
            </button>
          </div>
        )}
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Xác nhận gửi điểm bảo vệ</DialogTitle>
          </DialogHeader>
          <div className="text-xs text-slate-600 space-y-2.5">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="font-semibold">Sinh viên:</span>
                <b className="text-slate-900">
                  {item.studentName} ({item.studentCode})
                </b>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Hội đồng bảo vệ:</span>
                <b className="text-slate-800">
                  {board.councilCode} · {ROLE_LABEL[board.myRole]}
                </b>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold">Điểm bạn chấm:</span>
                <span className="text-xl font-black text-[#1565C0]">
                  {total.toFixed(1)} <span className="text-xs text-slate-400">/ 10</span>
                </span>
              </div>
              {reference && (
                <div className="flex justify-between text-slate-500">
                  <span>{reference.title}:</span>
                  <b className="text-slate-700">{reference.avg.toFixed(1)} điểm</b>
                </div>
              )}
            </div>
            {isOutlier && reference && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                <span>
                  Điểm bạn chấm (<b>{total.toFixed(1)}</b>) lệch <b>{deviation.toFixed(1)} điểm</b> so với{' '}
                  {reference.title.toLowerCase()} (<b>{reference.avg.toFixed(1)}</b>). Điểm lệch từ 1,5 trở lên chỉ bị
                  cảnh báo và vẫn được tính vào điểm trung bình (QĐ 1305 – Điều 9). Hãy kiểm tra lại trước khi gửi.
                </span>
              </div>
            )}
            <p className="text-[11px] text-slate-500 italic">
              Điểm được tổng hợp tự động vào bảng điểm chung của Hội đồng. Trong thời gian tổ chức bảo vệ bạn vẫn có
              thể sửa và gửi lại.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)} disabled={saveMutation.isPending}>
              Xem lại
            </Button>
            <Button
              size="sm"
              onClick={() => save(true)}
              disabled={saveMutation.isPending}
              className="bg-[#1565C0] hover:bg-[#0D47A1] text-white"
            >
              {saveMutation.isPending ? 'Đang gửi...' : 'Xác nhận gửi điểm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default DefenseGradingPanel
