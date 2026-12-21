import { CheckCircle2, XCircle } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { advisorNote, examinerNote, toScoreRows } from '../services/score.service'
import type { StudentScoreResponse } from '../types/score.types'

interface ScoreResultCardProps {
  item: StudentScoreResponse
}

const formatScore = (score: number | null) => (score === null ? null : score.toFixed(1))

export function ScoreResultCard({ item }: ScoreResultCardProps) {
  const rows = toScoreRows(item)
  // Không đạt ở vòng hướng dẫn / phản biện (điểm < 5.5): lý do đã có ở cột Ghi chú
  const failedBeforeDefense = advisorNote(item) !== null || examinerNote(item) !== null
  // Đề tài bị đình chỉ (ví dụ quá hạn nộp lại báo cáo sau bảo vệ) thì Không đạt, dù điểm đều ≥ 5.5
  const isDisqualified = item.topicStatus === 'DISQUALIFIED'
  const defenseResult = failedBeforeDefense || isDisqualified ? 'FAILED' : item.defenseResult

  // Kết quả Đạt / Không đạt: BE xét theo điểm Hội đồng và điểm tổng kết (đều ≥ 5.5); FE bổ sung các trường hợp Không đạt ở trên
  const resultBadge = defenseResult && (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border',
        defenseResult === 'PASSED'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-rose-50 text-rose-700 border-rose-200',
      )}
    >
      {defenseResult === 'PASSED' ? (
        <CheckCircle2 className="w-3.5 h-3.5" />
      ) : (
        <XCircle className="w-3.5 h-3.5" />
      )}
      Kết quả: {defenseResult === 'PASSED' ? 'Đạt' : 'Không đạt'}
    </span>
  )

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-xl font-bold text-slate-900">Đồ án tốt nghiệp</h2>
        <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1565C0] border border-blue-200">
          {item.semesterName}
        </span>
      </div>

      <div className="text-sm text-slate-500 font-medium">
        Đề tài:{' '}
        {item.topicName ? (
          <span className="text-slate-800 font-semibold">{item.topicName}</span>
        ) : (
          <span className="italic text-slate-400">Chưa có tên đề tài</span>
        )}
      </div>

      {/* Điểm tổng kết: luôn lấy finalScore của BE, không tự tính */}
      <div className="pt-1">
        {item.finalScore !== null ? (
          <div className="flex items-center gap-3 flex-wrap text-sm font-medium text-slate-600">
            <span>
              Điểm tổng kết:{' '}
              <span className="text-2xl font-bold text-[#1565C0]">{item.finalScore.toFixed(1)}</span>
            </span>
            {resultBadge}
            {/* Lý do đình chỉ sau bảo vệ chưa có ở cột Ghi chú nên hiện ở đây */}
            {isDisqualified && !failedBeforeDefense && item.disqualificationReason && (
              <span className="text-xs font-medium text-rose-700">Lý do: {item.disqualificationReason}</span>
            )}
          </div>
        ) : failedBeforeDefense ? (
          // Không đạt hướng dẫn / phản biện thì không có điểm tổng kết, chỉ hiện kết quả
          <div className="flex items-center gap-3 flex-wrap">{resultBadge}</div>
        ) : (
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-slate-700">Chưa có điểm tổng kết</div>
            <div className="text-xs italic text-slate-500">
              {/* Điểm tổng kết tính theo QĐ1305 khi có kết quả bảo vệ (không có trọng số) */}
              Điểm Hội đồng và điểm tổng kết được công bố sau khi Hội đồng hoàn tất bảo vệ.
            </div>
          </div>
        )}
      </div>

      {/* Bảng điểm 3 nhóm */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 mt-4">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-700 font-semibold">
            <tr>
              <th className="py-3 px-4">Loại điểm</th>
              <th className="py-3 px-4 w-56">Điểm</th>
              <th className="py-3 px-4">Ghi chú</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-600">
            {rows.map((row) => (
              <tr key={row.key} className="hover:bg-slate-50/50 transition-colors">
                <td className="py-3.5 px-4 font-semibold text-slate-800">{row.label}</td>
                <td className="py-3.5 px-4 font-bold text-slate-900">
                  <div className="flex items-center gap-2 flex-wrap">
                    {formatScore(row.score) ?? (
                      <span className="font-normal italic text-slate-400">Chưa có điểm</span>
                    )}
                  </div>
                </td>
                {/* Lý do không đạt; đạt hoặc chưa đủ điểm thì để trống */}
                <td className="py-3.5 px-4 font-medium text-rose-700">{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
