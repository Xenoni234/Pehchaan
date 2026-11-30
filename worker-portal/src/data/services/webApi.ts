import { supabase } from './supabaseClient'

// The Pehchaan web app (Next.js) owns on-demand jobs, GPS check-in, payout requests and builder
// contracts. The portal calls those APIs with the same Supabase session as a Bearer token.
const WEB_URL = import.meta.env.VITE_WEB_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function webApi<T = any>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) throw new ApiError('Please log in again.', 401)

  let response: Response
  try {
    response = await fetch(`${WEB_URL}${path}`, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError('Could not reach Pehchaan. Check your connection.', 0)
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(data?.error || 'Something went wrong.', response.status)
  return data as T
}

// ---- Shapes returned by the web APIs ----

export type BookingStatus = 'REQUESTED' | 'ACCEPTED' | 'DECLINED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

export interface Booking {
  id: string
  status: BookingStatus
  category: string
  address: string
  rate: number
  createdAt: string
  acceptedAt: string | null
  startedAt: string | null
  completedAt: string | null
  customer: { id: string; name: string; phone: string | null; latitude: number | null; longitude: number | null }
  review: { rating: number; comment: string | null } | null
  paidAt: string | null
  paymentMethod: 'CASH' | 'UPI' | null
}

export interface WorkerDashboard {
  worker: {
    name: string
    pehchaanId: string | null
    verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED'
    rejectionReason: string | null
    category: string
    dailyRate: number
    isOnline: boolean
    ratingAvg: number
    ratingCount: number
  }
  earnings: { bookingToday: number; bookingTotal: number }
  siteEarnings: { unpaidDays: number; unpaidWages: number; pendingPayouts: number; paidWages: number }
  sites: {
    employmentId: string
    name: string
    location: string
    latitude: number | null
    longitude: number | null
    dailyWage: number
    roleTitle: string
    contractorName: string
    markedToday: boolean
  }[]
}

export interface ContractRequest {
  id: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED'
  message: string | null
  siteName: string
  siteLocation: string
  builderName: string
  createdAt: string
}

export const ATTENDANCE_RADIUS_M = 300

export function getBrowserLocation(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is not supported on this device.'))
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => reject(new Error('Could not get your location. Please allow location access.')),
      { enableHighAccuracy: true, timeout: 15000 },
    )
  })
}
