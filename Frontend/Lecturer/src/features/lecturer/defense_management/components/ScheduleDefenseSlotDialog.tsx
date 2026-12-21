import React, { useState } from 'react'
import { AlertCircle, Clock, User } from 'lucide-react'
import { isApiError } from '@/shared/types'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormField,
  Input,
  Select,
} from '@/shared/components/ui'
import { useScheduleDefenseSlot, getDefenseScheduleErrorMessage } from '../hooks/useDefenseSchedule'
import type { DefenseSlot } from '../types'
import { formatDateSlash, formatTimeSlot } from '../utils/defenseDateUtils'
import type { DefenseShift } from './DefenseScheduleBoard'

interface ScheduleDefenseSlotDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  councilPublicId: string
  student: DefenseSlot | null
  /** Vị trí hiện tại của sinh viên trong ca (1 = đầu ca) */
  positionInSession?: number
  /** Số sinh viên đang thuộc từng ca (theo id ca) */
  sessionStudentCounts: Record<string, number>
  sessions: DefenseShift[]
  defaultRoom?: string | null
}

/** Sửa lịch 1 sinh viên: chọn ca (giờ lấy theo ca, chỉ đọc), vị trí trong ca và phòng */
export const ScheduleDefenseSlotDialog: React.FC<ScheduleDefenseSlotDialogProps> = ({
  open,
  onOpenChange,
  councilPublicId,
  student,
  positionInSession,
  sessionStudentCounts,
  sessions,
  defaultRoom,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#1565C0]" />
          <span>Chỉnh sửa lịch bảo vệ</span>
        </DialogTitle>
        <DialogDescription className="text-xs text-slate-500">
          Giờ bảo vệ lấy theo ca. Thay đổi được thông báo tới sinh viên và các thành viên Hội đồng.
        </DialogDescription>
      </DialogHeader>
      {open && student && (
        <SlotForm
          key={student.defenseAssignmentPublicId}
          councilPublicId={councilPublicId}
          student={student}
          positionInSession={positionInSession}
          sessionStudentCounts={sessionStudentCounts}
          sessions={sessions}
          defaultRoom={defaultRoom}
          onClose={() => onOpenChange(false)}
        />
      )}
    </DialogContent>
  </Dialog>
)

interface SlotFormProps {
  councilPublicId: string
  student: DefenseSlot
  /** Vị trí hiện tại của sinh viên trong ca (1 = đầu ca) */
  positionInSession?: number
  /** Số sinh viên đang thuộc từng ca (theo id ca) */
  sessionStudentCounts: Record<string, number>
  sessions: DefenseShift[]
  defaultRoom?: string | null
  onClose: () => void
}

const SlotForm: React.FC<SlotFormProps> = ({
  councilPublicId,
  student,
  positionInSession,
  sessionStudentCounts,
  sessions,
  defaultRoom,
  onClose,
}) => {
  const mutation = useScheduleDefenseSlot(councilPublicId)
  const [sessionId, setSessionId] = useState(
    () => sessions.find((s) => s.id === student.sessionPublicId)?.id ?? '',
  )
  const [slotOrder, setSlotOrder] = useState(String(positionInSession ?? 1))
  const [room, setRoom] = useState(student.room || defaultRoom || '')
  const [errors, setErrors] = useState<{ session?: string; slotOrder?: string; room?: string; server?: string }>({})

  const session = sessions.find((s) => s.id === sessionId)
  // Giữ nguyên ca: chọn vị trí 1..n. Chuyển sang ca khác (hoặc xếp lần đầu): luôn xếp cuối ca, không chọn vị trí
  const isSameSession = Boolean(session && session.id === student.sessionPublicId)
  const sessionCount = session ? (sessionStudentCounts[session.id] ?? 0) : 0
  const maxPosition = isSameSession ? Math.max(sessionCount, 1) : sessionCount + 1
  const positionValue = session && !isSameSession ? String(maxPosition) : slotOrder

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const order = Number(positionValue)
    if (!session) {
      setErrors({ session: 'Vui lòng chọn ca bảo vệ' })
      return
    }
    if (positionValue.trim() === '' || !Number.isInteger(order) || order < 1 || order > maxPosition) {
      setErrors({
        slotOrder:
          maxPosition === 1
            ? 'Ca chỉ có 1 sinh viên, vị trí trong ca phải là 1'
            : `Vị trí trong ca phải là số nguyên từ 1 đến ${maxPosition}`,
      })
      return
    }
    setErrors({})
    mutation.mutate(
      {
        defenseAssignmentPublicId: student.defenseAssignmentPublicId,
        data: { slotOrder: order, room: room.trim() || defaultRoom || null, sessionPublicId: session.id },
      },
      {
        onSuccess: onClose,
        onError: (err) => {
          if (isApiError(err) && err.code === 3145) setErrors({ room: err.message })
          else setErrors({ server: getDefenseScheduleErrorMessage(err) })
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-extrabold text-slate-900 text-[13px] flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-blue-600" />
            {student.studentName}
          </span>
          <span className="font-mono text-slate-500 font-semibold">MSSV: {student.studentCode}</span>
        </div>
        <div className="text-slate-600 line-clamp-2" title={student.topicName ?? ''}>
          <strong className="text-slate-700">Đề tài:</strong> {student.topicName || 'Chưa có tên đề tài'}
        </div>
      </div>

      {errors.server && (
        <div role="alert" className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errors.server}</span>
        </div>
      )}

      <FormField label="Ca bảo vệ" error={errors.session} required>
        <Select aria-label="Ca bảo vệ" value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
          <option value="">{sessions.length === 0 ? 'Chưa có ca nào' : 'Chọn ca'}</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {formatDateSlash(s.date)} {formatTimeSlot(s.startTime)}
            </option>
          ))}
        </Select>
      </FormField>

      {session && (
        <p className="text-xs text-slate-600">
          Giờ bảo vệ: <b>{formatDateSlash(session.date)}</b>, {formatTimeSlot(session.startTime)} –{' '}
          {formatTimeSlot(session.endTime)}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <FormField
          label="Vị trí trong ca"
          error={errors.slotOrder}
          hint={
            session && !isSameSession
              ? 'Chuyển ca: sinh viên được xếp cuối ca.'
              : `1 = bảo vệ đầu tiên của ca, nhập từ 1 đến ${maxPosition}.`
          }
          required
        >
          <Input
            type="number"
            min={1}
            max={maxPosition}
            value={positionValue}
            disabled={Boolean(session) && !isSameSession}
            onChange={(e) => setSlotOrder(e.target.value)}
            className="w-full text-xs"
          />
        </FormField>
        <FormField
          label="Phòng bảo vệ"
          error={errors.room}
          hint="Bỏ trống sẽ lấy địa điểm mặc định của Hội đồng."
        >
          <Input
            type="text"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder={defaultRoom ?? ''}
            className="w-full text-xs"
          />
        </FormField>
      </div>

      <DialogFooter className="pt-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending} className="text-xs">
          Hủy
        </Button>
        <Button type="submit" disabled={mutation.isPending} className="text-xs bg-[#1565C0] hover:bg-[#0D47A1] text-white">
          {mutation.isPending ? 'Đang lưu...' : 'Lưu lịch bảo vệ'}
        </Button>
      </DialogFooter>
    </form>
  )
}
