import React from 'react'
import { Select } from '@/shared/components/ui'
import type { DefenseSemesterFilter as DefenseSemesterFilterState } from '../hooks/useDefenseSemesterFilter'

interface DefenseSemesterFilterProps {
  filter: DefenseSemesterFilterState
}

/** 2 ô chọn Năm học / Học kỳ, cùng kiểu với màn Duyệt đề cương */
export const DefenseSemesterFilter: React.FC<DefenseSemesterFilterProps> = ({ filter }) => {
  const {
    semesters,
    semestersLoading,
    selectedSemesterId,
    selectedSemester,
    academicYears,
    termsOfYear,
    setSelectedSemesterId,
    handleAcademicYearChange,
  } = filter

  return (
    <div className="flex flex-wrap items-center gap-2 shrink-0">
      <Select
        aria-label="Chọn năm học"
        containerClassName="w-[140px]"
        value={selectedSemester?.academicYear ?? ''}
        onChange={(e) => handleAcademicYearChange(e.target.value)}
        disabled={semestersLoading || academicYears.length === 0}
        className="h-10 border-slate-200 text-sm font-semibold text-slate-800"
      >
        {academicYears.length === 0 ? (
          <option value="">Chưa có năm học</option>
        ) : (
          academicYears.map((year) => (
            <option key={year} value={year}>
              {year.replace('-', '–')}
            </option>
          ))
        )}
      </Select>

      <Select
        aria-label="Chọn học kỳ"
        containerClassName="w-[140px]"
        value={selectedSemesterId}
        onChange={(e) => setSelectedSemesterId(e.target.value)}
        disabled={semestersLoading || semesters.length === 0}
        className="h-10 border-slate-200 text-sm font-semibold text-slate-800"
      >
        {(selectedSemester?.academicYear ? termsOfYear : semesters).map((sem) => (
          <option key={sem.publicId} value={sem.publicId}>
            {sem.term || sem.name}
          </option>
        ))}
      </Select>
    </div>
  )
}
