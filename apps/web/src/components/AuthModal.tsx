import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  async function quickLogin(demoEmail: string) {
    setError('');
    setBusy(true);
    try {
      await login(demoEmail, 'demo1234');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quick login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/20 bg-[#131722] p-6 text-[#F5F2EB] shadow-[8px_8px_0px_#FCD02F]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl uppercase tracking-wide text-[#FCD02F]">
            {mode === 'login' ? 'SIGN IN TO RESTROBUDDY' : 'CREATE GUEST ACCOUNT'}
          </h2>
          <button onClick={onClose} className="rounded-lg p-1 text-stone-400 hover:bg-white/10 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 rounded-2xl border border-white/15 bg-[#0B0D12] p-3">
          <p className="font-mono-tech mb-2 text-[11px] font-bold uppercase tracking-wider text-[#FCD02F]">
            1-Click Demo Accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => quickLogin('customer@restrobuddy.dev')}
              className="rounded-lg border border-white/15 bg-[#131722] px-2 py-1.5 text-xs font-medium text-stone-200 hover:border-[#FCD02F] hover:text-[#FCD02F]"
            >
              Customer
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => quickLogin('chef@restrobuddy.dev')}
              className="rounded-lg border border-white/15 bg-[#131722] px-2 py-1.5 text-xs font-medium text-stone-200 hover:border-[#FCD02F] hover:text-[#FCD02F]"
            >
              Chef (KDS)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => quickLogin('admin@restrobuddy.dev')}
              className="rounded-lg border border-white/15 bg-[#131722] px-2 py-1.5 text-xs font-medium text-stone-200 hover:border-[#FCD02F] hover:text-[#FCD02F]"
            >
              Admin
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-300">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
                placeholder="Priya Sharma"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-300">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
              placeholder="••••••"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="font-display w-full rounded-full bg-[#FCD02F] py-2.5 text-base uppercase tracking-wider text-[#0B0D12] hover:bg-[#FF6B35] hover:text-white disabled:opacity-50"
          >
            {busy ? 'PLEASE WAIT...' : mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-stone-400">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="font-semibold text-[#FCD02F] hover:underline"
          >
            {mode === 'login' ? 'Register' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
}
