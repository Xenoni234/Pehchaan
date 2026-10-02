'use client';
import { useState } from 'react';
import Modal from './Modal';
import { api, getBrowserLocation } from '@/lib/api-client';
import { CATEGORIES } from '@/lib/constants';

/** Edit the signed-in user's profile. `profile` is the GET /api/profile response. */
export default function ProfileModal({ profile, onClose, onSaved, requireAddress = false }) {
  const [form, setForm] = useState({
    name: profile.name || '',
    address: profile.address || '',
    latitude: profile.latitude ?? null,
    longitude: profile.longitude ?? null,
    category: profile.worker?.category || '',
    dailyRate: profile.worker?.dailyRate ?? '',
    companyName: profile.companyName || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const useMyLocation = async () => {
    setLocating(true);
    setError('');
    try {
      const coords = await getBrowserLocation();
      setForm((f) => ({ ...f, ...coords }));
    } catch (err) {
      setError(err.message);
    }
    setLocating(false);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const body = {
      name: form.name,
      address: form.address,
      latitude: form.latitude,
      longitude: form.longitude,
    };
    if (profile.role === 'WORKER') {
      body.category = form.category;
      body.dailyRate = Number(form.dailyRate);
    }
    if (profile.role === 'CONTRACTOR' || profile.role === 'BUILDER') body.companyName = form.companyName;

    const res = await api('/api/profile', { method: 'PATCH', body });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSaved(res.data);
  };

  const hasLocation = form.latitude !== null && form.longitude !== null;

  return (
    <Modal title="My Profile" onClose={onClose}>
      <form onSubmit={save} className="stack">
        {error && <div className="alert alert-error">{error}</div>}
        <p className="muted">{profile.email}{profile.phone ? ` · ${profile.phone}` : ''}</p>
        {profile.worker?.pehchaanId && <p className="muted">Pehchaan ID: {profile.worker.pehchaanId}</p>}

        <div>
          <label className="label" htmlFor="p-name">Full name</label>
          <input id="p-name" className="input" required minLength={2} value={form.name} onChange={set('name')} />
        </div>

        {(profile.role === 'CONTRACTOR' || profile.role === 'BUILDER') && (
          <div>
            <label className="label" htmlFor="p-company">Company name</label>
            <input id="p-company" className="input" required minLength={2} value={form.companyName} onChange={set('companyName')} />
          </div>
        )}

        {profile.role === 'WORKER' && (
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 160 }}>
              <label className="label" htmlFor="p-category">Category</label>
              <select id="p-category" className="input" value={form.category} onChange={set('category')}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 120 }}>
              <label className="label" htmlFor="p-rate">Daily rate (₹)</label>
              <input id="p-rate" className="input" type="number" min={100} max={10000} required value={form.dailyRate} onChange={set('dailyRate')} />
            </div>
          </div>
        )}

        <div>
          <label className="label" htmlFor="p-address">
            Address {requireAddress && <span style={{ color: '#ef4444' }}>*</span>}
          </label>
          <textarea
            id="p-address"
            className="input"
            rows={3}
            required={requireAddress}
            placeholder={requireAddress ? 'Needed so workers can reach you' : 'Optional'}
            value={form.address}
            onChange={set('address')}
          />
        </div>

        <div className="row-between">
          <span className="muted">{hasLocation ? `📍 ${form.latitude.toFixed(4)}, ${form.longitude.toFixed(4)}` : 'No location saved'}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={useMyLocation} disabled={locating}>
            {locating ? 'Locating…' : 'Use my location'}
          </button>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </form>
    </Modal>
  );
}
