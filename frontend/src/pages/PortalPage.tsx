import { ShieldCheck } from 'lucide-react';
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
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authError, setAuthError] = useState('');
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
    try {
      await login(email, password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const handleAcceptInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!inviteToken) return;
    setAuthError('');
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
        <div className="rounded-2xl border border-[#14213D]/12 bg-white p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#14213D] text-[#C59B27]">
              <ShieldCheck className="h-6 w-6" />
            </div>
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

          {inviteToken ? (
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
                className="w-full rounded-lg bg-[#14213D] py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#0C1528]"
              >
                Activate Account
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
                  placeholder="namita.tiwari@namitra.edu"
                  className="w-full rounded-lg border border-[#14213D]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">Password</label>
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
                className="w-full rounded-lg bg-[#14213D] py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#0C1528]"
              >
                Sign In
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
