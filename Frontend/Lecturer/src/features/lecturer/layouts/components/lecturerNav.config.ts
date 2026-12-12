import type { LucideIcon } from 'lucide-react'
import {
  Award,
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileText,
  FolderArchive,
  FolderGit2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'

export type LecturerNavBadgeKey =
  | 'topicAssignmentGroup'
  | 'supervisorRequests'
  | 'topicProposals'
  | 'outlines'
  | 'thesisExecutionGroup'
  | 'reports'
  | 'defenseGroup'

export interface LecturerSubNavItem {
  to: string
  label: string
  icon: LucideIcon
  badgeKey?: LecturerNavBadgeKey
  end?: boolean
}

export interface LecturerNavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badgeKey?: LecturerNavBadgeKey
  children?: LecturerSubNavItem[]
}

export const lecturerNavItems: LecturerNavItem[] = [
  {
    to: '/lecturer/topic-assignment',
    label: 'Giao đề tài',
    icon: ClipboardList,
    badgeKey: 'topicAssignmentGroup',
    children: [
      {
        to: '/lecturer/supervisor-requests',
        label: 'Duyệt đơn đăng ký HD',
        icon: UserPlus,
        badgeKey: 'supervisorRequests',
      },
      {
        to: '/lecturer/topic-proposals',
        label: 'Duyệt tên đề tài',
        icon: FileText,
        badgeKey: 'topicProposals',
      },
      {
        to: '/lecturer/outline-review',
        label: 'Duyệt đề cương',
        icon: FileCheck2,
        badgeKey: 'outlines',
      },
    ],
  },
  {
    to: '/lecturer/thesis-execution',
    label: 'Làm đồ án',
    icon: FolderGit2,
    badgeKey: 'thesisExecutionGroup',
    children: [
      {
        to: '/lecturer/report-check',
        label: 'Kiểm tra báo cáo',
        icon: ShieldCheck,
        badgeKey: 'reports',
      },
      {
        to: '/lecturer/guiding-evaluation',
        label: 'Đánh giá hướng dẫn',
        icon: ClipboardCheck,
      },
    ],
  },
  {
    to: '/lecturer/defense-group',
    label: 'Bảo vệ đồ án',
    icon: Award,
    badgeKey: 'defenseGroup',
    children: [
      {
        to: '/lecturer/defense',
        label: 'Lịch bảo vệ & phản biện',
        icon: FileText,
        end: true,
      },
      {
        to: '/lecturer/defense/councils',
        label: 'Hội đồng bảo vệ',
        icon: ShieldCheck,
      },
    ],
  },
  {
    to: '/lecturer/templates',
    label: 'Tài liệu mẫu',
    icon: FolderArchive,
  },
  {
    to: '/lecturer/workload',
    label: 'Thống kê giờ của tôi',
    icon: ChartColumn,
  },
]
