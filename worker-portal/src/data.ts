import type { IconName } from "./components/ui"
export type Role = "Worker" | "Contractor" | "Admin"
export type WorkerProfile = {
  name: string
  dob: string
  gender: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  postal: string
  workType: string
  role: string
  experience: string
  id: string
  verified: boolean
}
export const initialProfile: WorkerProfile = {
  name: "Ramesh Kumar",
  dob: "1988-06-15",
  gender: "Male",
  phone: "9876544829",
  email: "ramesh.kumar@example.com",
  address: "24, Ganesh Nagar, Hinjewadi",
  city: "Pune",
  state: "Maharashtra",
  postal: "411057",
  workType: "Construction",
  role: "Mason",
  experience: "8",
  id: "PEH-MH-7K29Q4",
  verified: true,
}
export type Skill = {
  name: string
  category: string
  proficiency: string
  status: string
}
export const initialSkills: Skill[] = [
  {
    name: "Masonry",
    category: "Construction",
    proficiency: "Expert",
    status: "Verified",
  },
  {
    name: "Carpentry",
    category: "Construction",
    proficiency: "Intermediate",
    status: "Verified",
  },
  {
    name: "Welding",
    category: "Metalwork",
    proficiency: "Advanced",
    status: "Verified",
  },
  {
    name: "Plumbing",
    category: "Building services",
    proficiency: "Intermediate",
    status: "Pending",
  },
  {
    name: "Electrical Work",
    category: "Building services",
    proficiency: "Beginner",
    status: "Not verified",
  },
]
export const navigation: Record<Role, {
  label: string
  icon: IconName
}[]> = {
  Worker: [
    { label: "Dashboard", icon: "home" },
    { label: "Profile", icon: "identity" },
    { label: "Employment", icon: "work" },
    { label: "Skills", icon: "skill" },
    { label: "Attendance", icon: "calendar" },
    { label: "Wages", icon: "wallet" },
    { label: "Schemes", icon: "shield" },
    { label: "Notifications", icon: "bell" },
    { label: "Settings", icon: "settings" },
  ],
  Contractor: [
    { label: "Dashboard", icon: "home" },
    { label: "Workforce", icon: "users" },
    { label: "Worksites", icon: "building" },
    { label: "Jobs", icon: "work" },
    { label: "Attendance", icon: "calendar" },
    { label: "Wages", icon: "wallet" },
    { label: "Reports", icon: "chart" },
    { label: "Notifications", icon: "bell" },
    { label: "Settings", icon: "settings" },
  ],
  Admin: [
    { label: "Overview", icon: "home" },
    { label: "Workers", icon: "users" },
    { label: "Contractors", icon: "building" },
    { label: "Verification", icon: "shield" },
    { label: "Schemes", icon: "document" },
    { label: "Analytics", icon: "chart" },
    { label: "Notifications", icon: "bell" },
    { label: "Settings", icon: "settings" },
  ],
}
export const employmentRecords = [
  {
    id: 1,
    role: "Mason",
    contractor: "ABC Construction",
    worksite: "Mumbai Site",
    city: "Mumbai, Maharashtra",
    start: "Jan 2025",
    end: "Present",
    status: "Active",
    verification: "Verified",
    wage: 800,
    supervisor: "Vikram Sharma",
    description: "Residential construction · Brickwork, masonry and plastering",
  },
  {
    id: 2,
    role: "Mason",
    contractor: "Patil Builders",
    worksite: "Green Valley Apartments",
    city: "Pune, Maharashtra",
    start: "Jun 2024",
    end: "Dec 2024",
    status: "Completed",
    verification: "Verified",
    wage: 750,
    supervisor: "Anil Patil",
    description:
      "Residential construction · Structural masonry and exterior finishing",
  },
  {
    id: 3,
    role: "Construction Helper",
    contractor: "Sharma Constructions",
    worksite: "Metro Heights",
    city: "Pune, Maharashtra",
    start: "Jan 2024",
    end: "May 2024",
    status: "Completed",
    verification: "Verified",
    wage: 650,
    supervisor: "Rohit Sharma",
    description: "Site preparation · Material handling and masonry assistance",
  },
  {
    id: 4,
    role: "Mason",
    contractor: "Buildwell Projects",
    worksite: "Riverside Homes",
    city: "Nashik, Maharashtra",
    start: "Jul 2023",
    end: "Dec 2023",
    status: "Completed",
    verification: "Under Review",
    wage: 700,
    supervisor: "Suresh Desai",
    description:
      "Residential construction · Internal partition walls and brickwork",
  },
]
export type Wage = {
  id: number
  period: string
  date: string
  worksite: string
  days: number
  hours: number
  gross: number
  deductions: number
  net: number
  status: string
  paymentDate: string
}
export const wages: Wage[] = [
  {
    id: 1,
    period: "23 – 28 Jun 2025",
    date: "2025-06-28",
    worksite: "Mumbai Site",
    days: 6,
    hours: 48,
    gross: 4800,
    deductions: 0,
    net: 4800,
    status: "Pending",
    paymentDate: "—",
  },
  {
    id: 2,
    period: "16 – 21 Jun 2025",
    date: "2025-06-21",
    worksite: "Mumbai Site",
    days: 6,
    hours: 48,
    gross: 4800,
    deductions: 0,
    net: 4800,
    status: "Paid",
    paymentDate: "24 Jun 2025",
  },
  {
    id: 3,
    period: "09 – 14 Jun 2025",
    date: "2025-06-14",
    worksite: "Mumbai Site",
    days: 6,
    hours: 48,
    gross: 4800,
    deductions: 200,
    net: 4600,
    status: "Paid",
    paymentDate: "17 Jun 2025",
  },
  {
    id: 4,
    period: "02 – 07 Jun 2025",
    date: "2025-06-07",
    worksite: "Mumbai Site",
    days: 6,
    hours: 48,
    gross: 4800,
    deductions: 0,
    net: 4800,
    status: "Paid",
    paymentDate: "10 Jun 2025",
  },
  {
    id: 5,
    period: "26 – 31 May 2025",
    date: "2025-05-31",
    worksite: "Mumbai Site",
    days: 6,
    hours: 48,
    gross: 4800,
    deductions: 0,
    net: 4800,
    status: "Paid",
    paymentDate: "03 Jun 2025",
  },
  {
    id: 6,
    period: "16 – 21 Dec 2024",
    date: "2024-12-21",
    worksite: "Green Valley Apartments",
    days: 6,
    hours: 48,
    gross: 4500,
    deductions: 0,
    net: 4500,
    status: "Paid",
    paymentDate: "24 Dec 2024",
  },
]
export const money = (n: number) => `₹${n.toLocaleString("en-IN")}`
export type Scheme = {
  id: string
  name: string
  shortName: string
  provider: string
  category: string
  icon: IconName
  description: string
  benefits: string
  eligibility: string
  status: string
  website: string
  documents: string[]
}
export const schemes: Scheme[] = [
  {
    id: "pmsby",
    name: "Pradhan Mantri Suraksha Bima Yojana",
    shortName: "PMSBY",
    provider: "Government of India",
    category: "Insurance",
    icon: "shield",
    description:
      "An affordable accident insurance scheme to help protect you and your family.",
    benefits:
      "Accidental death or total disability cover of ₹2 lakh; ₹1 lakh for partial disability.",
    eligibility:
      "Generally for bank account holders aged 18–70 who consent to enrolment and premium auto-debit.",
    status: "Information",
    website: "https://www.jansuraksha.gov.in/",
    documents: [
      "Identity proof",
      "Bank account details",
      "Enrolment and consent form",
    ],
  },
  {
    id: "bocw",
    name: "BOCW Welfare Fund",
    shortName: "BOCW",
    provider: "Maharashtra BOCW Welfare Board",
    category: "Worker Welfare",
    icon: "work",
    description:
      "Support for the people who build our homes, workplaces and communities.",
    benefits:
      "State-specific assistance for education, health, family welfare and housing.",
    eligibility:
      "Construction workers generally aged 18–60 with at least 90 days of construction work in the preceding 12 months. State rules apply.",
    status: "Under Review",
    website: "https://mahabocw.in/",
    documents: [
      "Identity and age proof",
      "Address proof",
      "90-day work certificate",
      "Bank account details",
    ],
  },
  {
    id: "esic",
    name: "Employees’ State Insurance",
    shortName: "ESIC",
    provider: "Employees’ State Insurance Corporation",
    category: "Healthcare",
    icon: "heart",
    description:
      "Medical care and social protection for employees covered by the ESI scheme.",
    benefits:
      "Medical care and applicable sickness, maternity, disability and dependants’ benefits.",
    eligibility:
      "Depends on covered employment, establishment coverage and applicable wage limits. Ask your employer about ESI registration.",
    status: "Information",
    website: "https://www.esic.gov.in/",
    documents: [
      "Employer ESI registration",
      "Identity proof",
      "Family details",
    ],
  },
  {
    id: "ayushman",
    name: "Ayushman Bharat – PM-JAY",
    shortName: "PM-JAY",
    provider: "National Health Authority",
    category: "Healthcare",
    icon: "heart",
    description:
      "Access to hospital care for families covered by the national health assurance scheme.",
    benefits:
      "Up to ₹5 lakh per family per year for covered hospitalisation at empanelled hospitals.",
    eligibility:
      "Eligibility depends on official beneficiary criteria and applicable state arrangements. Being a worker alone does not establish eligibility.",
    status: "Information",
    website: "https://beneficiary.nha.gov.in/",
    documents: [
      "Identity proof",
      "Family details",
      "Beneficiary eligibility verification",
    ],
  },
  {
    id: "pension",
    name: "Pradhan Mantri Shram Yogi Maandhan",
    shortName: "PM-SYM",
    provider: "Ministry of Labour & Employment",
    category: "Financial Support",
    icon: "wallet",
    description:
      "A voluntary contributory pension scheme for eligible unorganised workers.",
    benefits:
      "A minimum assured pension of ₹3,000 per month after age 60, subject to scheme conditions.",
    eligibility:
      "Generally ages 18–40, monthly income up to ₹15,000, and other exclusions including EPFO, ESIC and NPS membership.",
    status: "Not Eligible",
    website: "https://maandhan.in/",
    documents: [
      "Identity proof",
      "Bank account details",
      "Income and eligibility declaration",
    ],
  },
  {
    id: "training",
    name: "Skill India Training",
    shortName: "SKILL INDIA",
    provider: "Ministry of Skill Development & Entrepreneurship",
    category: "Training",
    icon: "skill",
    description:
      "Build practical skills and explore recognised training opportunities close to you.",
    benefits:
      "Access to available skill training and certification programmes. Availability varies by course and location.",
    eligibility:
      "Age, education and experience requirements vary by programme. Check the selected course.",
    status: "Application Started",
    website: "https://www.skillindiadigital.gov.in/",
    documents: ["Identity proof", "Education details where required"],
  },
]
export const designSections = [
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
export default initialProfile
