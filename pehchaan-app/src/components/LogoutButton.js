'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';

export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const logout = async () => {
    setBusy(true);
    await api('/api/auth/logout', { method: 'POST' });
    setBusy(false);
    router.replace('/');
    router.refresh(); // re-render the server header without the session
  };
  return (
    <button className="btn btn-outline btn-sm" onClick={logout} disabled={busy}>
      {busy ? '…' : 'Logout'}
    </button>
  );
}
