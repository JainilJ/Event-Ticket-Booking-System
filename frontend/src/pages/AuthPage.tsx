import { ArrowLeft, ArrowUpRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AmbientBackground } from '../components/AmbientBackground';
import { useAuth } from '../context/AuthContext';

export type AuthMode = 'login' | 'register';

interface AuthPageProps {
  initialMode?: AuthMode;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage({ initialMode = 'login' }: AuthPageProps) {
  const navigate = useNavigate();
  const { user, login, register } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegisterMode = mode === 'register';

  useEffect(() => {
    setMode(initialMode);
    setErrorMessage(null);
    setInfoNotice(null);
  }, [initialMode]);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setInfoNotice(null);
    navigate(nextMode === 'register' ? '/register' : '/login', { replace: true });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (isRegisterMode && trimmedName.length < 2) {
      setErrorMessage('Full name must be at least 2 characters');
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters');
      return;
    }

    setErrorMessage(null);
    setInfoNotice(null);
    setIsSubmitting(true);

    try {
      if (isRegisterMode) {
        await register({ name: trimmedName, email: trimmedEmail, password });
      } else {
        await login({ email: trimmedEmail, password, rememberMe });
      }
      navigate('/');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to complete authentication request';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-hidden">
      <AmbientBackground />

      <header className="relative z-10 border-b border-white/70 bg-white/35 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-sm">
              <Sparkles className="h-4 w-4 fill-current" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-sm font-extrabold tracking-tight text-zinc-900">
                TICKETFLOW
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                LIVE EVENT TICKETING
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-5 text-xs font-medium text-zinc-700">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 transition hover:text-[#FE6D73]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
            <Link to="/" className="hidden transition hover:text-zinc-950 sm:inline">
              Explore Events
            </Link>
            <span className="hidden text-zinc-500 sm:inline">Support</span>
            <span className="hidden font-semibold text-zinc-700 sm:inline">EN</span>
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <section className="glass-panel w-full max-w-[440px] rounded-[28px] p-7 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/90 bg-white/75 text-zinc-900 shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-zinc-950">
              Welcome to TicketFlow
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 sm:text-sm">
              {isRegisterMode
                ? 'Create your account to reserve seats and manage live bookings.'
                : 'Sign in to access your tickets, upcoming events, and bookings.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-6 grid grid-cols-2 rounded-xl border border-stone-200/70 bg-stone-200/45 p-1 backdrop-blur-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isRegisterMode}
              onClick={() => switchMode('login')}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                !isRegisterMode
                  ? 'bg-white text-[#FE6D73] shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegisterMode}
              onClick={() => switchMode('register')}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                isRegisterMode
                  ? 'bg-white text-[#FE6D73] shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {isRegisterMode && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-zinc-800"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Sarah Jenkins"
                  className="glass-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-zinc-800"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                className="glass-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-zinc-800"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="glass-input w-full rounded-xl py-2.5 pl-3.5 pr-20 text-sm text-zinc-900 placeholder:text-zinc-400"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition hover:bg-white/70 hover:text-zinc-900"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Show</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {!isRegisterMode && (
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 text-zinc-700">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-3.5 w-3.5 rounded border-stone-300 text-[#FE6D73] focus:ring-[#FE6D73]"
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setInfoNotice('Contact your event administrator to reset account credentials.')
                  }
                  className="font-medium text-[#FE6D73] transition hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-[#FE6D73]/40 bg-[#FE6D73]/15 px-3.5 py-2.5 text-xs font-medium text-rose-900"
              >
                {errorMessage}
              </div>
            )}

            {infoNotice && (
              <div className="rounded-xl border border-[#227C9D]/30 bg-[#227C9D]/10 px-3.5 py-2.5 text-xs font-medium text-[#227C9D]">
                {infoNotice}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#FE6D73] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(254,109,115,0.34)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {isSubmitting
                  ? isRegisterMode
                    ? 'Creating account...'
                    : 'Signing in...'
                  : isRegisterMode
                    ? 'Create account'
                    : 'Sign in'}
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-zinc-600">
            {isRegisterMode ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#FE6D73] hover:underline"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-[#FE6D73] hover:underline"
                >
                  Sign up
                </button>
              </>
            )}
          </p>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-zinc-500">
            By continuing, you agree to TicketFlow&apos;s Terms of Service &amp; Privacy Policy.
          </p>
        </section>
      </main>
    </div>
  );
}
