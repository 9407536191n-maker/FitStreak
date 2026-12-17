import { useState } from 'react';
import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { UserSession } from '../types/activity';
import { loginAsGuest, loginWithCredentials, registerAccount } from '../utils/auth';

interface AuthScreenProps {
  onAuthenticated: (session: UserSession) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const res = await registerAccount(name, email, password);
        if (!res.ok || !res.session) {
          setError(res.error ?? 'Unable to create account.');
          return;
        }
        onAuthenticated(res.session);
      } else {
        const res = await loginWithCredentials(email, password);
        if (!res.ok || !res.session) {
          setError(res.error ?? 'Unable to log in.');
          return;
        }
        onAuthenticated(res.session);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleGuestAccess() {
    const session = loginAsGuest();
    onAuthenticated(session);
  }

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            FitStreak
          </h1>
          <p className="text-sm text-zinc-400">
            Track daily movement, hydration, steps, and weekly goals in one dark workspace.
          </p>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 sm:p-7 space-y-5">
          {/* Segmented Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-900 rounded-lg border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[40px] rounded-md text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Log In
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-zinc-300">
                  Full Name
                </label>
                <div className="mt-1.5 relative">
                  <User
                    className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Arjun Sharma"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-zinc-800 bg-black text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-300">
                Email Address
              </label>
              <div className="mt-1.5 relative">
                <Mail
                  className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-zinc-800 bg-black text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-300">
                Password
              </label>
              <div className="mt-1.5 relative">
                <Lock
                  className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-zinc-800 bg-black text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-400 bg-rose-950/50 border border-rose-900 rounded-lg px-3 py-2"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{mode === 'login' ? 'Log In to FitStreak' : 'Create Free Account'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-zinc-800" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-zinc-950 px-3 text-zinc-500">or</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGuestAccess}
            className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 text-sm font-medium hover:bg-zinc-800 hover:text-white transition-colors"
          >
            Continue as Guest Demo (Arjun)
          </button>

          <p className="text-[11px] text-center text-zinc-500 leading-relaxed">
            Accounts and activity logs are stored securely in your browser so your history remains private after refresh.
          </p>
        </div>
      </div>
    </div>
  );
}
