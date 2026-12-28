import { useState } from 'react';
import { ShieldCheck, Sparkles, FileText, Bell } from 'lucide-react';
import { apiFetch, setToken } from '../api';
import { DogIllustration, CatIllustration } from '../components/PetIllustrations';

export default function AuthPage({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin
        ? { email: form.email, password: form.password }
        : form;
      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-paw-blue-50 via-paw-blue-50 to-paw-mint-50 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full bg-white rounded-3xl shadow-xl overflow-hidden grid md:grid-cols-2 border border-paw-blue-100">
        {/* Left Hero */}
        <div className="bg-gradient-to-br from-paw-blue-600 to-paw-blue-700 text-white p-8 md:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="bg-white/20 p-2 rounded-xl">
                <ShieldCheck className="w-7 h-7 text-white" />
              </div>
              <span className="text-2xl font-bold tracking-tight">PawCover</span>
            </div>
            <h1 className="text-3xl font-bold leading-tight mb-3">
              Smart Pet Insurance, Made Simple.
            </h1>
            <p className="text-paw-blue-100 text-sm leading-relaxed mb-6">
              Compare plans side-by-side, understand hidden exclusions with AI, organize vet bills, and track claims in one stress-free dashboard.
            </p>
            <div className="flex items-center gap-4 mb-6">
              <DogIllustration className="w-20 h-20 drop-shadow" />
              <CatIllustration className="w-20 h-20 drop-shadow" />
            </div>
          </div>

          <div className="space-y-3 text-sm text-paw-blue-50">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-paw-mint-300 shrink-0" />
              <span>AI-powered plain-English policy explanations</span>
            </div>
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-paw-blue-300 shrink-0" />
              <span>Vet bill & claim document vault (PDF, JPG, PNG)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-paw-mint-300 shrink-0" />
              <span>Renewal, claim status & vet appointment alerts</span>
            </div>
          </div>
        </div>

        {/* Right Form */}
        <div className="p-8 md:p-10 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-slate-800 mb-1">
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {isLogin ? 'Sign in to manage your pets and policies.' : 'Start protecting your dogs and cats today.'}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Alex Johnson"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-paw-blue-500 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="alex@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-paw-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-paw-blue-500 text-sm"
              />
            </div>

            {!isLogin && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="(555) 123-4567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-paw-blue-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">City / Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Austin, TX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-paw-blue-500 text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-paw-blue-600 hover:bg-paw-blue-700 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-600">
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
              className="text-paw-blue-600 font-semibold hover:underline cursor-pointer"
            >
              {isLogin ? 'Register' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
