import { useState, type FormEvent } from "react"
import LocationPicker, { type PickedLocation } from "../maps/LocationPicker"
import type { WorksiteCreateRequest, WorksiteResponse } from "../../data/services/worksiteService"

/** Create/edit form for a worksite, with a map pin used for workers' GPS check-in. */
export default function WorksiteForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: WorksiteResponse | null
  submitLabel: string
  onSubmit: (data: WorksiteCreateRequest) => Promise<void>
  onCancel?: () => void
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    city: initial?.city ?? "",
    state: initial?.state ?? "Maharashtra",
    dailyWage: initial?.dailyWage != null ? String(initial.dailyWage) : "650",
  })
  const [location, setLocation] = useState<PickedLocation | null>(
    initial?.latitude != null && initial?.longitude != null ? { latitude: initial.latitude, longitude: initial.longitude } : null,
  )
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    if (!location) {
      setError("Drop a pin where the site is. Workers mark GPS attendance against this point.")
      return
    }
    setSaving(true)
    try {
      await onSubmit({
        name: form.name.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        latitude: location.latitude,
        longitude: location.longitude,
        dailyWage: Number(form.dailyWage),
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form-grid" onSubmit={submit}>
      {error && <div className="work-banner error" style={{ margin: 0 }}>{error}</div>}
      <label>
        Site name
        <input required maxLength={255} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Andheri Heights Phase 2" />
      </label>
      <div>
        <span style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Location on map</span>
        <LocationPicker
          value={location}
          onChange={(loc) => {
            setLocation(loc)
            if (loc.shortLabel && !form.city) setForm((f) => ({ ...f, city: loc.shortLabel ?? f.city }))
          }}
        />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <label>
          Area / city
          <input required maxLength={100} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </label>
        <label>
          State
          <input required maxLength={100} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
        </label>
        <label>
          Daily wage (₹)
          <input type="number" min={100} max={10000} required value={form.dailyWage} onChange={(e) => setForm({ ...form, dailyWage: e.target.value })} />
        </label>
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        {onCancel && (
          <button type="button" className="secondary-button" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
        <button type="submit" className="primary-button" disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  )
}
