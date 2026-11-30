import 'server-only';
import { PORTAL_ROLES, PORTAL_URL, ROLE_HOME } from './constants';

/** Public origin from proxy headers so redirects don't fall back to container bind host (0.0.0.0). */
export function requestOrigin(request) {
  const host = request.headers.get('x-forwarded-host')?.split(',')[0].trim() || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim() || 'http';
  return host ? `${proto}://${host}` : request.url;
}

/** Where to send a user after login/signup. Workers and contractors may also open the worker portal. */
export function loginDestinations(role) {
  return {
    redirectTo: ROLE_HOME[role] || '/',
    ...(PORTAL_ROLES.includes(role) && { portalUrl: '/api/auth/portal' }),
  };
}

/**
 * URL that signs the user into the worker portal. The tokens travel in the URL fragment,
 * which browsers never send to a server; the portal stores them and clears the fragment.
 */
export function portalHandoffUrl(session) {
  const hash = new URLSearchParams({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  return `${PORTAL_URL}/auth/callback#${hash}`;
}
