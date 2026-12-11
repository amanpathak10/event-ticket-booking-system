import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import AuthForm from './components/AuthForm.jsx';
import EventCard from './components/EventCard.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import MyBookings from './components/MyBookings.jsx';

const input = 'rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500';
const emptyFilters = { name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' };

export default function App() {
  const [auth, setAuth] = useState(() => JSON.parse(localStorage.getItem('auth') || 'null'));
  const [view, setView] = useState('events');
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);
  const token = auth?.token;
  const isAdmin = auth?.user?.role === 'admin';

  const loadEvents = useCallback(async (f = filters) => {
    if (!token) return;
    const params = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== ''));
    try { setEvents(await api(params.size ? `/events/search?${params}` : '/events', { token })); }
    catch (e) { notify(e.message, 'error'); }
  }, [token, filters, notify]);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    try { setBookings(await api('/bookings/me', { token })); } catch (e) { notify(e.message, 'error'); }
  }, [token, notify]);

  useEffect(() => { loadEvents(emptyFilters); loadBookings(); }, [token]); // eslint-disable-line

  const handleAuth = async (mode, form) => {
    const data = await api(`/auth/${mode}`, { method: 'POST', body: form });
    localStorage.setItem('auth', JSON.stringify(data));
    setAuth(data); setView('events');
    notify(mode === 'login' ? `Welcome, ${data.user.name}` : 'Account created');
  };
  const logout = () => { localStorage.removeItem('auth'); setAuth(null); setEvents([]); setBookings([]); };

  const act = async (fn, success) => {
    try { await fn(); notify(success); await loadEvents(); await loadBookings(); }
    catch (e) { notify(e.message, 'error'); }
  };
  const book = (event, tickets) => act(
    () => api(`/events/${event.id}/book`, { token, method: 'POST', body: { tickets } }),
    `Booked ${tickets} ticket(s) for ${event.name}`);
  const cancel = (b) => act(() => api(`/bookings/${b.id}/cancel`, { token, method: 'POST' }), 'Booking cancelled, seats returned');
  const saveEvent = (payload, id) => act(async () => {
    await api(id ? `/events/${id}` : '/events', { token, method: id ? 'PUT' : 'POST', body: payload });
    setEditing(null);
  }, id ? 'Event updated' : 'Event created');
  const deleteEvent = (event) => { if (window.confirm(`Delete ${event.name}?`)) act(() => api(`/events/${event.id}`, { token, method: 'DELETE' }), 'Event deleted'); };
  const addSeats = (event, seats) => act(() => api(`/events/${event.id}/add-seats`, { token, method: 'POST', body: { seats } }), `Added ${seats} seats to ${event.name}`);

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 via-slate-50 to-white">
      <header className="bg-gradient-to-r from-violet-700 to-indigo-600 text-white shadow-lg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">🎟 Event Ticket Booking</h1>
            <p className="text-sm text-violet-200">Concerts, conferences, sports & theatre — book in seconds.</p>
          </div>
          {auth && (
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden sm:inline">{auth.user.name} ({auth.user.role})</span>
              <button onClick={() => setView('events')} className={`rounded-full px-4 py-1.5 font-semibold ${view === 'events' ? 'bg-white text-violet-700' : 'bg-white/20 hover:bg-white/30'}`}>Events</button>
              <button onClick={() => { setView('bookings'); loadBookings(); }} className={`rounded-full px-4 py-1.5 font-semibold ${view === 'bookings' ? 'bg-white text-violet-700' : 'bg-white/20 hover:bg-white/30'}`}>My Bookings</button>
              <button onClick={logout} className="rounded-full bg-white/20 px-4 py-1.5 font-semibold hover:bg-white/30">Logout</button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        {toast && <div role="status" className={`rounded-2xl px-5 py-3 font-medium shadow ${toast.type === 'error' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'}`}>{toast.message}</div>}
        {!auth ? <AuthForm onAuth={handleAuth} notify={notify} /> : view === 'bookings' ? (
          <><h2 className="text-2xl font-bold text-slate-900">My Bookings</h2><MyBookings bookings={bookings} onCancel={cancel} /></>
        ) : (
          <>
            <section className="rounded-3xl bg-white p-5 shadow-md">
              <h2 className="font-bold text-slate-900">Search & filter</h2>
              <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); loadEvents(); }}>
                <input className={input} placeholder="Name" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} />
                <input className={input} placeholder="Venue" value={filters.venue} onChange={(e) => setFilters({ ...filters, venue: e.target.value })} />
                <select className={input} value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                  <option value="">All categories</option>
                  {['Concert', 'Conference', 'Sports', 'Theatre', 'Workshop', 'Other'].map((c) => <option key={c}>{c}</option>)}
                </select>
                <input className={input} type="date" aria-label="From date" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} />
                <input className={input} type="date" aria-label="To date" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} />
                <input className={`${input} w-28`} type="number" min="0" placeholder="Min ₹" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
                <input className={`${input} w-28`} type="number" min="0" placeholder="Max ₹" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
                <button className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700">Search</button>
                <button type="button" className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium" onClick={() => { setFilters(emptyFilters); loadEvents(emptyFilters); }}>Reset</button>
              </form>
            </section>
            {isAdmin && <AdminPanel editing={editing} onSave={saveEvent} onCancelEdit={() => setEditing(null)} />}
            <h2 className="text-2xl font-bold text-slate-900">Upcoming events</h2>
            {events.length === 0
              ? <p className="rounded-3xl bg-white p-8 text-center text-slate-500 shadow-md">No upcoming events match. {isAdmin ? 'Add one above.' : ''}</p>
              : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {events.map((event) => <EventCard key={event.id} event={event} onBook={book} isAdmin={isAdmin}
                    onEdit={setEditing} onDelete={deleteEvent} onAddSeats={addSeats} />)}
                </div>}
          </>
        )}
      </main>
      <footer className="pb-8 text-center text-xs text-slate-400">Event Ticket Booking System · Incubyte Software Craftsperson assessment</footer>
    </div>
  );
}
