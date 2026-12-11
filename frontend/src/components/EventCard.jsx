import { useState } from 'react';
const fmt = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export default function EventCard({ event, onBook, isAdmin, onEdit, onDelete, onAddSeats }) {
  const [tickets, setTickets] = useState(1);
  const [seats, setSeats] = useState(10);
  const started = new Date(event.startsAt) <= new Date();
  const soldOut = event.seatsAvailable < 1;
  const disabled = started || soldOut;
  return (
    <article className="flex flex-col rounded-3xl bg-white p-6 shadow-md ring-1 ring-slate-100">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">{event.category}</span>
        <span className="text-xs font-medium text-slate-400">{event.eventCode}</span>
      </div>
      <h3 className="mt-3 text-xl font-bold text-slate-900">{event.name}</h3>
      <p className="mt-1 text-sm text-slate-500">📍 {event.venue}</p>
      <p className="text-sm text-slate-500">🗓 {fmt(event.startsAt)}</p>
      <div className="mt-4 flex items-end justify-between">
        <p className="text-2xl font-extrabold text-slate-900">₹{event.ticketPrice}</p>
        <p className={`text-sm font-semibold ${soldOut ? 'text-red-600' : 'text-emerald-600'}`}>
          {soldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}</p>
      </div>
      <div className="mt-4 flex gap-2">
        <input type="number" min="1" value={tickets} aria-label="Number of tickets"
          onChange={(e) => setTickets(Number(e.target.value))}
          className="w-20 rounded-xl border border-slate-300 px-3 py-2" />
        <button disabled={disabled} onClick={() => onBook(event, tickets)}
          className="flex-1 rounded-xl bg-violet-600 py-2 font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-slate-300">
          {started ? 'Event started' : soldOut ? 'Sold out' : 'Book tickets'}</button>
      </div>
      {isAdmin && (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
          <div className="flex gap-2">
            <button onClick={() => onEdit(event)} className="flex-1 rounded-lg bg-slate-100 py-1.5 text-sm font-medium hover:bg-slate-200">Edit</button>
            <button onClick={() => onDelete(event)} className="flex-1 rounded-lg bg-red-50 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100">Delete</button>
          </div>
          <div className="flex gap-2">
            <input type="number" min="1" value={seats} aria-label="Seats to add"
              onChange={(e) => setSeats(Number(e.target.value))} className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
            <button onClick={() => onAddSeats(event, seats)} className="flex-1 rounded-lg bg-emerald-50 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100">Add seats</button>
          </div>
        </div>
      )}
    </article>
  );
}
