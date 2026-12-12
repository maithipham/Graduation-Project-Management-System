import { lazy } from 'react'
import { Navigate } from 'react-router-dom'
import type { RouteObject } from 'react-router-dom'
import { LECTURER_BASE_PATH, LecturerLayout } from '@/features/lecturer'
import { withSuspense } from './withSuspense'

// Page nạp bằng lazy() → mỗi page là một chunk riêng, chỉ tải khi vào URL đó
const SupervisorRequestsPage = lazy(
  () =>
    import(
      '@/features/lecturer/supervisor_registration/pages/SupervisorRequestsPage'
    ),
)
const TopicProposalsPage = lazy(
  () => import('@/features/lecturer/topic_proposal/pages/TopicProposalsPage'),
)
const OutlineReviewPage = lazy(
  () => import('@/features/lecturer/outline_review/pages/OutlineReviewPage'),
)
const ReportCheckPage = lazy(
  () => import('@/features/lecturer/report_check/pages/ReportCheckPage'),
)
const GuidingEvaluationPage = lazy(
  () =>
    import(
      '@/features/lecturer/guiding_evaluation/pages/GuidingEvaluationPage'
    ),
)
const ThesisDefensePage = lazy(
  () =>
    import('@/features/lecturer/defense_management/pages/ThesisDefensePage'),
)
const DefenseCouncilPage = lazy(
  () =>
    import('@/features/lecturer/defense_management/pages/DefenseCouncilPage'),
)
const CouncilExaminerPage = lazy(
  () =>
    import('@/features/lecturer/defense_management/pages/CouncilExaminerPage'),
)
const ReviewRedirectPage = lazy(
  () =>
    import('@/features/lecturer/defense_management/pages/ReviewRedirectPage'),
)
const LecturerTemplatesPage = lazy(
  () =>
    import(
      '@/features/lecturer/template_management/pages/LecturerTemplatesPage'
    ),
)
const MyWorkloadPage = lazy(
  () => import('@/features/lecturer/workload_statistic/pages/MyWorkloadPage'),
)
const LecturerProfilePage = lazy(
  () =>
    import(
      '@/features/lecturer/profile_management/pages/LecturerProfilePage'
    ),
)

/**
 * Các trang chức năng giảng viên. Dùng chung cho 2 nơi:
 * - Cổng Giảng viên: basePath = '/lecturer'
 * - Cổng Trưởng bộ môn: basePath = '/department/lecturer' (TBM cũng là giảng viên)
 */
export function createLecturerFeatureRoutes(basePath: string): RouteObject[] {
  return [
    {
      // Giảng viên không có trang Tổng quan → chuyển sang trang đầu tiên của menu
      index: true,
      element: <Navigate to={`${basePath}/supervisor-requests`} replace />,
    },
    {
      path: 'topic-assignment',
      element: <Navigate to={`${basePath}/supervisor-requests`} replace />,
    },
    {
      path: 'supervisor-requests',
      element: withSuspense(<SupervisorRequestsPage />),
    },
    {
      path: 'topic-proposals',
      element: withSuspense(<TopicProposalsPage />),
    },
    {
      path: 'outline-review',
      element: withSuspense(<OutlineReviewPage />),
    },
    {
      path: 'thesis-execution',
      element: <Navigate to={`${basePath}/report-check`} replace />,
    },
    {
      path: 'report-check',
      element: withSuspense(<ReportCheckPage />),
    },
    {
      path: 'guiding-evaluation',
      element: withSuspense(<GuidingEvaluationPage />),
    },
    {
      path: 'progress-tracking',
      element: <Navigate to={`${basePath}/guiding-evaluation`} replace />,
    },
    {
      path: 'guiding-scores',
      element: <Navigate to={`${basePath}/guiding-evaluation`} replace />,
    },
    {
      path: 'defense',
      element: withSuspense(<ThesisDefensePage />),
    },
    {
      path: 'defense/councils',
      element: withSuspense(<DefenseCouncilPage />),
    },
    {
      path: 'defense/councils/:councilPublicId',
      element: withSuspense(<CouncilExaminerPage />),
    },
    {
      // Màn "Đánh giá phản biện" đã chuyển thành tab Phản biện trong Hội đồng
      path: 'defense/reviews',
      element: <Navigate to={`${basePath}/defense/councils`} replace />,
    },
    {
      path: 'defense/reviews/:examinerAssignmentPublicId',
      element: withSuspense(<ReviewRedirectPage />),
    },
    {
      path: 'templates',
      element: withSuspense(<LecturerTemplatesPage />),
    },
    {
      // Thống kê giờ đồ án của chính giáo viên
      path: 'workload',
      element: withSuspense(<MyWorkloadPage />),
    },
  ]
}

export const lecturerRoutes: RouteObject = {
  path: 'lecturer',
  element: <LecturerLayout />,
  children: [
    ...createLecturerFeatureRoutes(LECTURER_BASE_PATH),
    {
      path: 'profile',
      element: withSuspense(<LecturerProfilePage />),
    },
  ],
}

export default lecturerRoutes
