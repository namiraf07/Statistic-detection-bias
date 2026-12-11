import React, { useState } from 'react';
import { USER_PERSONAS } from '../data/seedData';
import { UserPersona, UserRole } from '../types';

interface LoginViewProps {
  onLogin: (persona: UserPersona) => void;
}

const ROLE_OPTIONS: Array<{ role: UserRole; email: string }> = [
  { role: 'Student', email: 'student.stats@simedar.demo' },
  { role: 'Analyst', email: 'weiming.analyst@simedar.demo' },
  { role: 'Reviewer', email: 'hafiz.reviewer@simedar.demo' },
];

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('Student');
  const [email, setEmail] = useState('student.stats@simedar.demo');
  const [password, setPassword] = useState('Demo#2026');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRolePick = (role: UserRole, roleEmail: string) => {
    setSelectedRole(role);
    setEmail(roleEmail);
    setErrorMsg(null);
    setForgotMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid practice email address.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Please enter your practice password.');
      return;
    }

    const matchedPersona =
      USER_PERSONAS[trimmedEmail] ??
      USER_PERSONAS[ROLE_OPTIONS.find((r) => r.role === selectedRole)?.email ?? 'hafiz.reviewer@simedar.demo'];

    onLogin({
      ...matchedPersona,
      email: trimmedEmail,
    });
  };

  const handleGoogleDemo = () => {
    const fallbackEmail =
      ROLE_OPTIONS.find((r) => r.role === selectedRole)?.email ?? 'student.stats@simedar.demo';
    onLogin(USER_PERSONAS[fallbackEmail]);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 lg:p-8">
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              balance
            </span>
          </div>
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">SamaGuard AI</h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-balance mt-1">
              Learn data statistics &amp; check AI fairness in simple steps.
            </p>
          </div>
        </div>

        {/* Frosted Glass Sign-In Card */}
        <section
          aria-label="Log in form"
          className="rounded-lg bg-light-surface-container-lowest/80 backdrop-blur-xl border border-light-outline-variant/60 p-6 sm:p-8 shadow-sm flex flex-col gap-5"
        >
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">Log In</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Sign in to key in data and explore stats
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container/80 text-light-on-secondary-container font-label text-label-sm shrink-0">
              <span>Student Friendly</span>
            </span>
          </header>

          {/* Quick Demo Role Picker */}
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Pick a practice account
            </span>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Practice account role">
              {ROLE_OPTIONS.map((opt) => {
                const isActive = selectedRole === opt.role;
                return (
                  <button
                    key={opt.role}
                    type="button"
                    onClick={() => handleRolePick(opt.role, opt.email)}
                    className={
                      isActive
                        ? 'px-2.5 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-sm transition-colors duration-state-change whitespace-nowrap'
                        : 'px-2.5 py-2 rounded-DEFAULT bg-light-surface-container-low border border-light-outline-variant/60 text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap'
                    }
                  >
                    {opt.role}
                  </button>
                );
              })}
            </div>
          </div>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-email" className="font-label text-label-lg text-light-on-surface">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-body text-body-md text-light-on-surface px-3.5 py-2.5 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="font-label text-label-lg text-light-on-surface">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setForgotMessage(
                      'Practice Mode uses pre-filled demo credentials (Demo#2026). Pick any role above to sign in right away.'
                    )
                  }
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest/90 font-mono text-mono-md text-light-on-surface px-3.5 py-2.5 pr-10 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface p-1"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-sm bg-critical-container/80 px-3 py-2 text-body-sm text-on-critical-container font-body">
                {errorMsg}
              </div>
            )}

            {forgotMessage && (
              <div className="rounded-sm bg-medium-container/80 px-3 py-2 text-body-sm text-on-medium-container font-body">
                {forgotMessage}
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 h-11 px-4 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Sign In to Workspace</span>
            </button>

            <div className="flex items-center gap-3 my-1">
              <div className="flex-1 h-px bg-light-outline-variant/60"></div>
              <span className="font-body text-body-sm text-light-on-surface-variant">or</span>
              <div className="flex-1 h-px bg-light-outline-variant/60"></div>
            </div>

            <button
              type="button"
              onClick={handleGoogleDemo}
              className="w-full inline-flex items-center justify-center gap-2 h-11 px-4 rounded-DEFAULT bg-light-surface-container-lowest/85 border border-light-outline-variant text-light-on-surface shadow-sm hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                login
              </span>
              <span className="font-label text-label-lg">Continue with Google</span>
            </button>
          </form>

          {/* Simple PDPA Privacy Notice */}
          <div className="rounded-md bg-light-surface-container-low/80 border border-light-outline-variant/50 p-3 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-light-primary text-title-md shrink-0" aria-hidden="true">
              verified_user
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              <strong>PDPA Safe Learning:</strong> Private IDs (like MyKad) are hidden automatically. Practice numbers
              are sample data—not real people.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
};
