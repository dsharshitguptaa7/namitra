import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest, type User } from '../api/client';
import { CryptoLoader } from '../components/CryptoLoader';
import { useAuth } from '../context/AuthContext';
import { AlumniDashboard } from './dashboards/AlumniDashboard';
import { FacultyAdminDashboard } from './dashboards/FacultyAdminDashboard';
import { StudentDashboard } from './dashboards/StudentDashboard';

export function PortalPage() {
  const { user, loading, login, setSession, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite');
  const resetToken = searchParams.get('reset_token');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [authError, setAuthError] = useState('');
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [inviteInfo, setInviteInfo] = useState<{ email: string; full_name: string; role: string } | null>(null);

  useEffect(() => {
    if (inviteToken) {
      apiRequest<{ email: string; full_name: string; role: string }>(`/api/auth/invites/${inviteToken}`)
        .then((info) => {
          setInviteInfo(info);
          setFullName(info.full_name || '');
        })
        .catch((e: Error) => setAuthError(e.message));
    }
  }, [inviteToken]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setBusyLabel('Verifying Credentials & Signing In...');
    try {
      await login(email, password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusyLabel(null);
    }
  };

  const handleAcceptInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!inviteToken) return;
    setAuthError('');
    setBusyLabel('Activating Academic Account...');
    try {
      const data = await apiRequest<{ access_token: string; user: User }>('/api/auth/accept-invite', {
        method: 'POST',
        body: JSON.stringify({
          token: inviteToken,
          full_name: fullName,
          password,
          consent_public: true,
        }),
      });
      setSession(data.access_token, data.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to accept invite');
    } finally {
      setBusyLabel(null);
    }
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setInfoMsg('');
    setBusyLabel('Generating Encrypted Reset Link...');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setInfoMsg(res.message);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to send reset email');
    } finally {
      setBusyLabel(null);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetToken) return;
    setAuthError('');
    setInfoMsg('');
    setBusyLabel('Updating Password Hash...');
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, new_password: newPassword }),
      });
      setNewPassword('');
      setSearchParams({});
      setInfoMsg('Password reset successful! Please sign in with your new password.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setBusyLabel(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <CryptoLoader label="Verifying Session Key..." sublabel="JWT • Academic Portal" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        {busyLabel && <CryptoLoader variant="overlay" label={busyLabel} sublabel="JWT • Bcrypt • Session Auth" />}
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/namitra-logo.svg"
              alt="NAMITRA Logo"
              className="mx-auto h-14 w-14 rounded-full object-cover border border-[#C59B27]/40 shadow-md"
            />
            <h1 className="font-editorial text-3xl font-bold text-[#14213D]">
              {inviteToken ? 'Accept NAMITRA Invite' : 'NAMITRA Portal'}
            </h1>
            <p className="text-xs text-[#64748B]">
              {inviteToken
                ? `Invited as ${inviteInfo?.role ?? 'Member'} (${inviteInfo?.email ?? 'verifying...'})`
                : 'Sign in as Faculty Admin, Student, or Alumni'}
            </p>
          </div>

          {authError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {authError}
            </div>
          )}

          {infoMsg && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
              {infoMsg}
            </div>
          )}

          {resetToken ? (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={Boolean(busyLabel)}
                className="flex w-full items-center justify-center rounded-lg bg-[#14213D] py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#0C1528] disabled:opacity-70"
              >
                {busyLabel ? <CryptoLoader variant="inline" label="Updating..." /> : 'Update Password'}
              </button>
            </form>
          ) : inviteToken ? (
            <form onSubmit={handleAcceptInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">Create Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={Boolean(busyLabel)}
                className="flex w-full items-center justify-center rounded-lg bg-[#14213D] py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#0C1528] disabled:opacity-70"
              >
                {busyLabel ? <CryptoLoader variant="inline" label="Activating..." /> : 'Activate Account'}
              </button>
            </form>
          ) : forgotMode ? (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">Registered Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@domain.com"
                  className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={Boolean(busyLabel)}
                className="flex w-full items-center justify-center rounded-lg bg-[#14213D] py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#0C1528] disabled:opacity-70"
              >
                {busyLabel ? <CryptoLoader variant="inline" label="Sending Link..." /> : 'Send Password Reset Link'}
              </button>
              <button
                type="button"
                onClick={() => setForgotMode(false)}
                className="w-full text-center text-xs font-semibold text-[#8A6A16] hover:underline"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@domain.com"
                  className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#14213D]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setAuthError('');
                      setInfoMsg('');
                    }}
                    className="text-[11px] font-semibold text-[#8A6A16] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={Boolean(busyLabel)}
                className="flex w-full items-center justify-center rounded-lg bg-[#14213D] py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#0C1528] disabled:opacity-70"
              >
                {busyLabel ? <CryptoLoader variant="inline" label="Authenticating..." /> : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (user.role === 'admin') {
    return <FacultyAdminDashboard user={user} onLogout={logout} />;
  }
  if (user.role === 'alumni') {
    return <AlumniDashboard user={user} onLogout={logout} />;
  }
  return <StudentDashboard user={user} onLogout={logout} />;
}
