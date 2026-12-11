const fmt = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export default function MyBookings({ bookings, onCancel }) {
  if (!bookings.length) return <p className="rounded-3xl bg-white p-8 text-center text-slate-500 shadow-md">No bookings yet. Book an event from the dashboard.</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {bookings.map((b) => {
        const cancellable = b.status === 'CONFIRMED' && new Date(b.startsAt) > new Date();
        return (
          <article key={b.id} className="rounded-3xl bg-white p-6 shadow-md">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-slate-900">{b.eventName}</h3>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${b.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{b.status}</span>
            </div>
            <p className="mt-1 text-sm text-slate-500">📍 {b.venue} · 🗓 {fmt(b.startsAt)}</p>
            <p className="mt-3 text-sm text-slate-600">{b.tickets} ticket(s) × ₹{b.ticketPrice} = <strong>₹{b.totalPrice}</strong></p>
            <p className="text-xs text-slate-400">Booked {fmt(b.bookedAt)}</p>
            {cancellable && <button onClick={() => onCancel(b)} className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100">Cancel booking</button>}
          </article>
        );
      })}
    </div>
  );
}
