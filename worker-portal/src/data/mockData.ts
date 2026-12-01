import { IconName } from "../components/AppUI"

export const navigation: {
  label: string
  icon: IconName
  group?: string
}[] = [
  { label: "Overview", icon: "home" },
  { label: "Voice assistant", icon: "mic" },
  { label: "Job requests", icon: "bell" },
  { label: "My identity", icon: "identity" },
  { label: "Employment", icon: "work", group: "MY LIVELIHOOD" },
  { label: "Attendance", icon: "calendar" },
  { label: "Wages & payments", icon: "wallet" },
  { label: "Skills & certificates", icon: "skill" },
  { label: "My documents", icon: "document" },
  { label: "Welfare schemes", icon: "shield", group: "GROW & THRIVE" },
  { label: "Opportunities", icon: "opportunity" },
  { label: "Phone line", icon: "phone" },
]

export const contractorNavigation: {
  label: string
  icon: IconName
  group?: string
}[] = [
  { label: "Overview", icon: "home" },
  { label: "Voice assistant", icon: "mic" },
  { label: "Hire requests", icon: "bell" },
  { label: "Profile", icon: "identity", group: "MANAGEMENT" },
  { label: "Worksites", icon: "work" },
  { label: "Jobs", icon: "work" },
  { label: "Workforce", icon: "work" },
  { label: "Attendance", icon: "calendar" },
  { label: "Wages", icon: "wallet" },
]

export const portrait = `${import.meta.env.BASE_URL}images/worker-portrait.jpg`
export const sitePhoto = `${import.meta.env.BASE_URL}images/construction-workers.jpg`

export const sections = [
  "01 Foundations",
  "02 Components",
  "03 Patterns",
  "04 Authentication",
  "05 Worker",
  "06 Contractor",
  "07 Admin",
  "08 Responsive",
  "09 Prototype",
]

export const transactions = [
  {
    title: "Weekly wage",
    date: "24 Jun 2025",
    amount: "₹4,800",
    status: "Paid",
    project: "Skyline Residency",
  },
  {
    title: "Weekly wage",
    date: "17 Jun 2025",
    amount: "₹4,800",
    status: "Paid",
    project: "Skyline Residency",
  },
  {
    title: "Weekly wage",
    date: "10 Jun 2025",
    amount: "₹4,200",
    status: "Paid",
    project: "Skyline Residency",
  },
]
