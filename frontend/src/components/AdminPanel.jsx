import { useEffect, useState } from 'react';
const input = 'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500';
const empty = { eventCode: '', name: '', venue: '', category: 'Concert', startsAt: '', ticketPrice: '', seatsAvailable: '' };
export default function AdminPanel({ editing, onSave, onCancelEdit }) {
  const [form, setForm] = useState(empty);
  useEffect(() => {
    if (editing) setForm({ ...editing, startsAt: editing.startsAt.slice(0, 16) });
    else setForm(empty);
  }, [editing]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    onSave({ ...form, ticketPrice: Number(form.ticketPrice), seatsAvailable: Number(form.seatsAvailable),
      startsAt: new Date(form.startsAt).toISOString() }, editing?.id);
  };
  return (
    <section className="rounded-3xl bg-white p-6 shadow-md">
      <h2 className="text-lg font-bold text-slate-900">{editing ? `Update event: ${editing.name}` : 'Admin: add event'}</h2>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input className={input} placeholder="Event code (unique)" required value={form.eventCode} onChange={set('eventCode')} />
        <input className={input} placeholder="Name" required value={form.name} onChange={set('name')} />
        <input className={input} placeholder="Venue" required value={form.venue} onChange={set('venue')} />
        <select className={input} value={form.category} onChange={set('category')}>
          {['Concert', 'Conference', 'Sports', 'Theatre', 'Workshop', 'Other'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className={input} type="datetime-local" required value={form.startsAt} onChange={set('startsAt')} />
        <input className={input} type="number" min="0" step="any" placeholder="Ticket price (₹)" required value={form.ticketPrice} onChange={set('ticketPrice')} />
        <input className={input} type="number" min="0" placeholder="Seats available" required value={form.seatsAvailable} onChange={set('seatsAvailable')} />
        <div className="flex gap-2">
          <button className="flex-1 rounded-xl bg-violet-600 py-2 text-sm font-semibold text-white hover:bg-violet-700">
            {editing ? 'Save changes' : 'Add event'}</button>
          {editing && <button type="button" onClick={onCancelEdit} className="rounded-xl bg-slate-100 px-4 text-sm font-medium">Cancel</button>}
        </div>
      </form>
    </section>
  );
}
