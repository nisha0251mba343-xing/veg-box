import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { OWNER_EMAIL } from '../types';

export function LoginPage({ navigate }: { navigate: (path: string) => void }) {
  const {
    loginWithEmail,
    loginWithGoogle,
    sendResetPassword,
    logout,
    firebaseUser,
    isAdmin,
    isOwnerEmail,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (firebaseUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-5">
        <h1 className="font-display text-2xl font-semibold text-[#111C16]">
          You are signed in
        </h1>
        <p className="text-sm text-[#4F6056]">Signed in as {firebaseUser.email}</p>
        <div className="space-y-3">
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(isAdmin ? '/admin' : isOwnerEmail ? '/admin-setup' : '/dashboard')}
              className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Open {isAdmin ? 'Admin Dashboard' : isOwnerEmail ? 'Owner Setup' : 'My Dashboard'}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-5 py-2.5 bg-white border border-[#DCE5DF] text-[#111C16] text-sm font-medium rounded-lg hover:bg-[#F3F6F4] cursor-pointer"
            >
              Sign Out
            </button>
          </div>
          <GoogleSignInButton
            loading={googleLoading}
            onClick={async () => {
              setErrorMsg('');
              setGoogleLoading(true);
              try {
                const res = await loginWithGoogle();
                if (res.isAdmin) navigate('/admin');
                else if (res.isOwnerEmail) navigate('/admin-setup');
                else navigate('/dashboard');
              } catch (err) {
                setErrorMsg(formatAuthError(err));
              } finally {
                setGoogleLoading(false);
              }
            }}
            label="Switch Google Account"
          />
          {errorMsg && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg text-left">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    );
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      if (resetMode) {
        await sendResetPassword(email);
        setSuccessMsg('Password reset email sent. Check your inbox.');
      } else {
        await loginWithEmail(email, password);
        navigate(email.trim().toLowerCase() === OWNER_EMAIL ? '/admin-setup' : '/dashboard');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setGoogleLoading(true);
    try {
      const result = await loginWithGoogle();
      if (result.isAdmin) {
        navigate('/admin');
      } else if (result.isOwnerEmail) {
        navigate('/admin-setup');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E2E8E3] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold text-[#111C16]">
            {resetMode ? 'Reset Password' : 'Sign In'}
          </h1>
          <p className="text-sm text-[#4F6056]">
            {resetMode
              ? 'Enter your registered email to receive a password reset link.'
              : 'Access your Organic Veg Box orders, addresses, and subscriptions.'}
          </p>
        </div>

        {!resetMode && (
          <div className="space-y-4">
            <GoogleSignInButton
              onClick={handleGoogle}
              loading={googleLoading}
              disabled={loading}
              label="Continue with Google"
            />
            <div className="relative flex items-center justify-center">
              <div className="border-t border-[#E2E8E3] w-full" />
              <span className="bg-white px-3 text-xs text-[#5B6D62] whitespace-nowrap">
                or sign in with email
              </span>
              <div className="border-t border-[#E2E8E3] w-full" />
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
            />
          </div>

          {!resetMode && (
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
              />
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg">{errorMsg}</p>
          )}
          {successMsg && (
            <p className="text-xs text-[#14472B] bg-[#EEF5F0] px-3 py-2 rounded-lg">{successMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Please wait...' : resetMode ? 'Send Reset Link' : 'Sign In with Email'}
          </button>
        </form>

        <div className="pt-2 border-t border-[#EEF2EF] flex flex-col gap-2 text-xs text-[#4F6056]">
          <button
            type="button"
            onClick={() => {
              setResetMode((r) => !r);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="text-left text-[#1B5E3A] hover:underline cursor-pointer"
          >
            {resetMode ? 'Back to Sign In' : 'Forgot password?'}
          </button>
          <div>
            New customer?{' '}
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="text-[#1B5E3A] font-medium hover:underline cursor-pointer"
            >
              Create an account
            </button>
          </div>
          <div>
            Store owner?{' '}
            <button
              type="button"
              onClick={() => navigate('/admin-setup')}
              className="text-[#1B5E3A] font-medium hover:underline cursor-pointer"
            >
              Owner Account Setup & Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage({ navigate }: { navigate: (path: string) => void }) {
  const { registerCustomer, loginWithGoogle } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await registerCustomer(name, email, password, phone);
      navigate(email.trim().toLowerCase() === OWNER_EMAIL ? '/admin-setup' : '/dashboard');
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      const result = await loginWithGoogle();
      if (result.isAdmin) {
        navigate('/admin');
      } else if (result.isOwnerEmail) {
        navigate('/admin-setup');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E2E8E3] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold text-[#111C16]">Create Account</h1>
          <p className="text-sm text-[#4F6056]">
            Register to save delivery addresses, place orders, and manage subscriptions.
          </p>
        </div>

        <GoogleSignInButton
          onClick={handleGoogleSignUp}
          loading={googleLoading}
          disabled={loading}
          label="Sign Up with Google"
        />

        <div className="relative flex items-center justify-center">
          <div className="border-t border-[#E2E8E3] w-full" />
          <span className="bg-white px-3 text-xs text-[#5B6D62] whitespace-nowrap">
            or register with email
          </span>
          <div className="border-t border-[#E2E8E3] w-full" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Phone (Optional)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">
              Password (min 6 chars) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Creating Account...' : 'Create Customer Account'}
          </button>
        </form>

        <p className="text-xs text-[#4F6056] pt-2 border-t border-[#EEF2EF]">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-[#1B5E3A] font-medium hover:underline cursor-pointer"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
}

export function AdminSetupPage({ navigate }: { navigate: (path: string) => void }) {
  const {
    firebaseUser,
    isAdmin,
    isOwnerEmail,
    sessionInfo,
    registerCustomer,
    loginWithEmail,
    loginWithGoogle,
    resendVerificationEmail,
    refreshSession,
    activateOwnerAdmin,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState(OWNER_EMAIL);
  const [password, setPassword] = useState('');
  const [name, setName] = useState('Nisha (Owner)');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await registerCustomer(name, email, password);
        setInfoMsg('Owner account registered. A verification email has been sent.');
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await activateOwnerAdmin();
      setInfoMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Activation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="bg-white border border-[#E2E8E3] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-7 h-7 text-[#1B5E3A] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold text-[#111C16]">
              Owner / Admin Portal & First-Time Setup
            </h1>
            <p className="text-sm text-[#4F6056]">
              Designated Owner Email:{' '}
              <span className="font-mono font-medium text-[#111C16]">{OWNER_EMAIL}</span>
            </p>
          </div>
        </div>

        <div className="bg-[#FAFBF9] border border-[#E2E8E3] rounded-xl p-4 text-xs text-[#4F6056] space-y-1.5 leading-relaxed">
          <p className="font-semibold text-[#111C16]">Secure One-Time Bootstrap Process:</p>
          <p>1. Register or sign in with the exact owner email ({OWNER_EMAIL}) using your private password or Google Sign-In.</p>
          <p>2. Verify the email address (Google Sign-In is verified automatically).</p>
          <p>3. Activate Admin Access below. Our server verifies your Firebase ID token and locks bootstrap permanently after activation.</p>
        </div>

        {isAdmin ? (
          <div className="bg-[#EEF5F0] border border-[#BFE0C9] rounded-xl p-5 space-y-3">
            <p className="text-sm font-semibold text-[#14472B]">
              Verified Owner Admin Access is Active
            </p>
            <p className="text-xs text-[#1B5E3A]">
              Signed in as {firebaseUser?.email}. Bootstrap is locked.
            </p>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-5 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Open Admin Dashboard
            </button>
          </div>
        ) : firebaseUser ? (
          <div className="space-y-4">
            <div className="p-4 border border-[#E2E8E3] rounded-xl text-sm space-y-2">
              <p>
                Signed in as: <span className="font-mono font-medium">{firebaseUser.email}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  Firebase UID: <span className="font-mono text-xs bg-[#F3F6F4] px-2 py-0.5 rounded">{firebaseUser.uid}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(firebaseUser.uid);
                    setInfoMsg('Copied Firebase UID to clipboard.');
                  }}
                  className="text-xs text-[#1B5E3A] underline cursor-pointer"
                >
                  Copy UID
                </button>
              </div>
              <p>
                Email Verified:{' '}
                <span className={firebaseUser.emailVerified ? 'text-[#1B5E3A] font-medium' : 'text-[#9A3412] font-medium'}>
                  {firebaseUser.emailVerified ? 'Yes' : 'No — verification required'}
                </span>
              </p>
            </div>

            {!isOwnerEmail ? (
              <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 space-y-3">
                <p className="text-xs text-[#B91C1C]">
                  This account ({firebaseUser.email}) is not the designated owner account ({OWNER_EMAIL}). Customers cannot elevate themselves to Admin.
                </p>
                <div className="space-y-2">
                  <GoogleSignInButton
                    loading={loading}
                    onClick={async () => {
                      setErrorMsg('');
                      setInfoMsg('');
                      setLoading(true);
                      try {
                        await loginWithGoogle();
                      } catch (err) {
                        setErrorMsg(formatAuthError(err));
                      } finally {
                        setLoading(false);
                      }
                    }}
                    label={`Sign In with Google (${OWNER_EMAIL})`}
                  />
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="w-full px-4 py-2 bg-white border border-[#FECACA] text-[#B91C1C] text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {!firebaseUser.emailVerified && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await resendVerificationEmail();
                        setInfoMsg('Verification email sent. Check your inbox, then click Refresh Status.');
                      }}
                      className="px-4 py-2 bg-white border border-[#DCE5DF] text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Send Verification Email
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await refreshSession();
                      }}
                      className="px-4 py-2 bg-[#111C16] text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Refresh Verification Status
                    </button>
                  </div>
                )}

                {sessionInfo?.bootstrapLocked ? (
                  <p className="text-xs text-[#4F6056]">
                    Bootstrap lock already exists. Refreshing session...
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={!firebaseUser.emailVerified || loading}
                    onClick={handleActivate}
                    className="w-full py-3 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Activating...' : 'Activate Owner Admin Access'}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <GoogleSignInButton
              loading={loading}
              onClick={async () => {
                setErrorMsg('');
                setInfoMsg('');
                setLoading(true);
                try {
                  await loginWithGoogle();
                } catch (err) {
                  setErrorMsg(formatAuthError(err));
                } finally {
                  setLoading(false);
                }
              }}
              label={`Sign In with Google (${OWNER_EMAIL})`}
            />

            <div className="relative flex items-center justify-center">
              <div className="border-t border-[#E2E8E3] w-full" />
              <span className="bg-white px-3 text-xs text-[#5B6D62] whitespace-nowrap">
                or use owner password
              </span>
              <div className="border-t border-[#E2E8E3] w-full" />
            </div>

            <div className="flex gap-1 p-1 bg-[#EFF3F0] rounded-lg">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  mode === 'login' ? 'bg-white text-[#111C16]' : 'text-[#4F6056]'
                }`}
              >
                Owner Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  mode === 'register' ? 'bg-white text-[#111C16]' : 'text-[#4F6056]'
                }`}
              >
                First-Time Password Setup
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#4F6056] mb-1">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">Owner Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">
                  Private Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                {loading
                  ? 'Processing...'
                  : mode === 'register'
                  ? 'Create Owner Account & Send Verification'
                  : 'Sign In as Owner'}
              </button>
            </form>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2.5 rounded-lg">{errorMsg}</p>
        )}
        {infoMsg && (
          <p className="text-xs text-[#14472B] bg-[#EEF5F0] px-3 py-2.5 rounded-lg">{infoMsg}</p>
        )}
      </div>
    </div>
  );
}
