import { useState } from 'react';
const input = 'w-full rounded-xl border border-slate-300 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-500';
export default function AuthForm({ onAuth, notify }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const submit = async (e) => {
    e.preventDefault();
    try { await onAuth(mode, form); }
    catch (err) { notify(err.message, 'error'); }
  };
  return (
    <div className="mx-auto mt-10 w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
      <h2 className="text-2xl font-bold text-slate-900">{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
      <p className="mt-1 text-sm text-slate-500">Demo admin: admin@example.com / admin123</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === 'register' && <input className={input} placeholder="Full name" required value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />}
        <input className={input} type="email" placeholder="Email" required value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input className={input} type="password" placeholder="Password" required value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button className="w-full rounded-xl bg-violet-600 py-2.5 font-semibold text-white hover:bg-violet-700">
          {mode === 'login' ? 'Login' : 'Register'}</button>
      </form>
      <button className="mt-4 text-sm font-medium text-violet-700 hover:underline"
        onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'New here? Register' : 'Already registered? Login'}</button>
    </div>
  );
}
