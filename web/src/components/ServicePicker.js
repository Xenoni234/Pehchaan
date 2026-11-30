'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SERVICES } from '@/lib/constants';

/** Hero search: pick a service and jump to the booking screen. */
export default function ServicePicker() {
  const router = useRouter();
  const [category, setCategory] = useState(SERVICES[0].category);
  return (
    <form
      className="search-card"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/customer?category=${encodeURIComponent(category)}`);
      }}
    >
      <select aria-label="Service" value={category} onChange={(e) => setCategory(e.target.value)}>
        {SERVICES.map((s) => (
          <option key={s.category} value={s.category}>{s.icon}  {s.category}</option>
        ))}
      </select>
      <button className="btn btn-primary" type="submit">Find workers</button>
    </form>
  );
}
