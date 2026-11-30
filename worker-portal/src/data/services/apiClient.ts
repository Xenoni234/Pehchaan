import { supabase } from './supabaseClient'

// Spring backend. Behind the docker gateway this is the same-origin path /api/v1.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api/v1'

const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'Please check the details and try again.',
  401: 'Your session has expired. Please log in again.',
  403: "You don't have access to this.",
  404: 'Not found.',
  409: 'This conflicts with an existing record.',
}

/** Reads the backend's error body ({ message } or { error }) into a user-facing message. */
export async function errorFromResponse(response: Response): Promise<Error> {
  const body = await response.json().catch(() => null)
  const message =
    body?.message || body?.error || body?.detail || FALLBACK_MESSAGES[response.status] || 'Something went wrong. Please try again.'
  const err = new Error(typeof message === 'string' ? message : 'Something went wrong. Please try again.')
  ;(err as Error & { status?: number }).status = response.status
  return err
}

export async function authHeader(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) throw new Error('Your session has expired. Please log in again.')
  return `Bearer ${session.access_token}`
}

export async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers)
  headers.set('Authorization', await authHeader())
  if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers })
  } catch {
    throw new Error('Could not reach Pehchaan. Check your connection.')
  }
  if (!response.ok) throw await errorFromResponse(response)
  if (response.status === 204) return null
  return response.json()
}
