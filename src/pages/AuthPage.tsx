import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, PlayCircle, Store } from 'lucide-react';
import { useStore } from '../context/StoreContext';

type AuthTab = 'signin' | 'signup' | 'forgot';

export function AuthPage() {
  const { navigate, signIn, createAccount, data } = useStore();
  const [tab, setTab] = useState<AuthTab>('signin');
  const [showPass, setShowPass] = useState(false);
  const [showSignupPass, setShowSignupPass] = useState(false);

  // Sign in state
  const [email, setEmail] = useState(data.profile.email);
  const [password, setPassword] = useState('••••••••••••');

  // Sign up state
  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  // Forgot state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    signIn(email);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim() || !businessName.trim()) {
      setError('Please enter your name and business name.');
      return;
    }
    if (!signupEmail.trim() || !signupEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (signupPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setError('');
    createAccount({
      ownerName,
      businessName,
      email: signupEmail,
      phone: signupPhone || '+234 803 456 7890',
    });
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setError('Enter your registered email address.');
      return;
    }
    setError('');
    setResetSent(true);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-background text-on-surface">
      {/* Left Brand Panel */}
      <aside className="hidden lg:flex lg:col-span-5 bg-secondary bg-forest-grid text-on-secondary p-10 flex-col justify-between min-h-screen">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="flex items-center gap-3 text-left self-start"
        >
          <span className="w-10 h-10 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </span>
          <div>
            <span className="text-base font-bold block leading-tight tracking-wide">
              NaijaBiz AI
            </span>
            <span className="text-xs opacity-80 block">
              Your business. Your assistant. Your control.
            </span>
          </div>
        </button>

        <div className="flex flex-col gap-6 max-w-md">
          <h1 className="text-[30px] font-bold leading-tight tracking-tight text-balance">
            Your daily shop records, simplified to a conversation.
          </h1>
          <ul className="flex flex-col gap-2.5 text-sm opacity-95">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              <span>English &amp; Nigerian Pidgin sales and expense capture</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              <span>Human-confirmed ledger updates and stock protection</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              <span>Printable Naira receipts ready for WhatsApp or thermal print</span>
            </li>
          </ul>
          <div className="bg-primary/65 border border-white/15 rounded-xl p-5">
            <p className="text-sm leading-relaxed">
              &ldquo;Before NaijaBiz AI, I used to lose track of credit sales in my notebook. Now I
              just tell the assistant in Pidgin and confirm.&rdquo;
            </p>
            <p className="text-xs font-semibold mt-3 opacity-90">
              — Bashir Abdullahi, Bashir Provision Store, Yaba
            </p>
          </div>
        </div>

        <p className="text-xs opacity-75">English &amp; Nigerian Pidgin supported · ₦ Naira Native</p>
      </aside>

      {/* Right Auth Card */}
      <main className="lg:col-span-7 flex flex-col items-center justify-center p-4 sm:p-8 min-h-screen">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="lg:hidden flex items-center gap-2 mb-6"
        >
          <span className="w-8 h-8 rounded-lg bg-primary text-on-primary inline-flex items-center justify-center">
            <Store className="w-4 h-4" />
          </span>
          <span className="text-base font-bold text-on-surface">NaijaBiz AI</span>
        </button>

        <div className="w-full max-w-md bg-surface border border-outline-variant rounded-2xl p-6 sm:p-8 shadow-[0_8px_30px_-14px_rgba(19,32,26,0.12)] flex flex-col gap-6">
          {/* Mode Tabs */}
          <div
            className="grid grid-cols-3 gap-1 bg-surface-container p-1 rounded-lg"
            role="tablist"
            aria-label="Authentication options"
          >
            {(
              [
                { id: 'signin', label: 'Sign In' },
                { id: 'signup', label: 'Create Account' },
                { id: 'forgot', label: 'Reset' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => {
                  setTab(item.id);
                  setError('');
                  setResetSent(false);
                }}
                className={`py-2 px-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-surface text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-lg bg-error-container text-on-error-container px-4 py-2.5 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Sign In */}
          {tab === 'signin' && (
            <form onSubmit={handleSignIn} className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-bold text-on-surface">Welcome back</h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  Sign in to manage your store and talk to NaijaBiz AI.
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Email address</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-on-surface">Password</span>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('forgot');
                      setForgotEmail(email);
                      setError('');
                    }}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 pr-10 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <div className="flex flex-col gap-2.5 mt-1">
                <button
                  type="submit"
                  className="w-full bg-primary text-on-primary hover:bg-secondary px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
                >
                  Sign In to Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="w-full inline-flex items-center justify-center gap-2 bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors"
                >
                  <PlayCircle className="w-4 h-4 text-primary" />
                  <span>Open Demo Store Directly</span>
                </button>
              </div>
            </form>
          )}

          {/* Create Account */}
          {tab === 'signup' && (
            <form onSubmit={handleSignUp} className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-bold text-on-surface">Create your free account</h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  Set up your shop in under 2 minutes.
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Full name</span>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Bashir Abdullahi"
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Business name</span>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Bashir Provision Store"
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-on-surface">Email address</span>
                  <input
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="you@shop.ng"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-on-surface">Phone number</span>
                  <input
                    type="tel"
                    value={signupPhone}
                    onChange={(e) => setSignupPhone(e.target.value)}
                    placeholder="+234 803 456 7890"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Password</span>
                <div className="relative">
                  <input
                    type={showSignupPass ? 'text' : 'password'}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 pr-10 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPass((v) => !v)}
                    aria-label={showSignupPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                  >
                    {showSignupPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                className="w-full bg-primary text-on-primary hover:bg-secondary px-4 py-2.5 rounded-lg text-sm font-semibold mt-1 transition-colors"
              >
                Create Business Account
              </button>
            </form>
          )}

          {/* Forgot Password */}
          {tab === 'forgot' && (
            <form onSubmit={handleForgot} className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-bold text-on-surface">Reset your password</h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  Enter your registered email or phone number and we will send a recovery link.
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Email address</span>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="bashir@bashirstore.ng"
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <button
                type="submit"
                className="w-full bg-primary text-on-primary hover:bg-secondary px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
              >
                Send Reset Link
              </button>

              {resetSent && (
                <div className="bg-success-container text-on-success-container rounded-lg p-3.5 text-sm font-medium">
                  Recovery link sent to {forgotEmail}. Check your inbox or SMS.
                </div>
              )}
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
