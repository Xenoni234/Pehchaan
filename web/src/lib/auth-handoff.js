import 'server-only';
import { PORTAL_ROLES, PORTAL_URL, ROLE_HOME } from './constants';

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
