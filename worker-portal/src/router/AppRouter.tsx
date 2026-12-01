import { createBrowserRouter, RouterProvider } from "react-router-dom"
import WorkerLayout from "../layouts/WorkerLayout"
import Overview from "../pages/worker/Overview"
import MyIdentity from "../pages/worker/MyIdentity"
import Employment from "../pages/worker/Employment"
import Attendance from "../pages/worker/Attendance"
import WagesPayments from "../pages/worker/WagesPayments"
import SkillsCertificates from "../pages/worker/SkillsCertificates"
import MyDocuments from "../pages/worker/MyDocuments"
import WelfareSchemes from "../pages/worker/WelfareSchemes"
import Opportunities from "../pages/worker/Opportunities"
import NotFound from "../pages/NotFound"
import ContractorLayout from "../layouts/ContractorLayout"
import ContractorOverview from "../pages/contractor/ContractorOverview"
import ContractorProfile from "../pages/contractor/ContractorProfile"

import ContractorWorksites from "../pages/contractor/ContractorWorksites"
import ContractorWorksiteDetail from "../pages/contractor/ContractorWorksiteDetail"

import ContractorJobs from "../pages/contractor/ContractorJobs"
import ContractorJobDetail from "../pages/contractor/ContractorJobDetail"
import ContractorWorkforce from "../pages/contractor/ContractorWorkforce"
import ContractorEmploymentDetail from "../pages/contractor/ContractorEmploymentDetail"
import { ContractorAttendance } from "../pages/contractor/ContractorAttendance"
import ContractorWages from "../pages/contractor/ContractorWages"
import ContractorWageDetail from "../pages/contractor/ContractorWageDetail"
import ContractorAssignedWorkerProfile from "../pages/contractor/ContractorAssignedWorkerProfile"
import Login from "../pages/auth/Login"
import JobRequests from "../pages/worker/JobRequests"
import ContractorHireRequests from "../pages/contractor/ContractorHireRequests"
import AuthCallback from "../pages/auth/AuthCallback"
import { RequireRole } from "../auth/RequireRole"
import VoiceAssistant from "../voice/VoiceAssistant"
import PhoneLine from "../voice/PhoneLine"

const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/auth/callback", element: <AuthCallback /> },
  {
    path: "/",
    element: (
      <RequireRole role="WORKER">
        <WorkerLayout />
      </RequireRole>
    ),
    children: [
      {
        path: "/",
        element: <Overview />,
      },
      {
        path: "/job-requests",
        element: <JobRequests />,
      },
      {
        path: "/my-identity",
        element: <MyIdentity />,
      },
      {
        path: "/employment",
        element: <Employment />,
      },
      {
        path: "/attendance",
        element: <Attendance />,
      },
      {
        path: "/wages-&-payments",
        element: <WagesPayments />,
      },
      {
        path: "/skills-&-certificates",
        element: <SkillsCertificates />,
      },
      {
        path: "/my-documents",
        element: <MyDocuments />,
      },
      {
        path: "/welfare-schemes",
        element: <WelfareSchemes />,
      },
      {
        path: "/opportunities",
        element: <Opportunities />,
      },
      {
        path: "/voice-assistant",
        element: <VoiceAssistant />,
      },
      {
        path: "/phone-line",
        element: <PhoneLine />,
      },
    ],
  },
  {
    path: "/contractor",
    element: (
      <RequireRole role="CONTRACTOR">
        <ContractorLayout />
      </RequireRole>
    ),
    children: [
      {
        path: "",
        element: <ContractorOverview />
      },
      {
        path: "hire-requests",
        element: <ContractorHireRequests />
      },
      {
        path: "voice-assistant",
        element: <VoiceAssistant />
      },
      {
        path: "profile",
        element: <ContractorProfile />
      },
      {
        path: "worksites",
        element: <ContractorWorksites />
      },
      {
        path: "worksites/:worksiteId",
        element: <ContractorWorksiteDetail />
      },
      {
        path: "jobs",
        element: <ContractorJobs />
      },
      {
        path: "jobs/:jobId",
        element: <ContractorJobDetail />
      },
      {
        path: "workforce",
        element: <ContractorWorkforce />
      },
      {
        path: "workforce/:employmentId",
        element: <ContractorEmploymentDetail />
      },
      {
        path: "workforce/:employmentId/worker",
        element: <ContractorAssignedWorkerProfile />
      },
      {
        path: "attendance",
        element: <ContractorAttendance />
      },
      {
        path: "wages",
        element: <ContractorWages />
      },
      {
        path: "wages/:wageId",
        element: <ContractorWageDetail />
      }
    ]
  },
  { path: "*", element: <NotFound /> },
], {
  // Served under /portal/ behind the gateway; "/" in local dev.
  basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/",
})

export function AppRouter() {
  return <RouterProvider router={router} />
}
