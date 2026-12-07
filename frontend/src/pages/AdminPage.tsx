import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import type { AdminDashboardStats, AdminUserItem, LoginActivityItem } from '../types/hostel';
import type { UserRole } from '../types/hostel';

export default function AdminPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [loginActivities, setLoginActivities] = useState<LoginActivityItem[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [newUser, setNewUser] = useState({
    username: '',
    email: '',
    password: '',
    role: 'RECEPTIONIST' as Exclude<UserRole, 'GUEST'>,
  });
  const [creatingUser, setCreatingUser] = useState(false);

  const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setCreatingUser(true);
    try {
      const { data } = await api.post<AdminUserItem>('/auth/admin/users', newUser);
      setUsers((current) => [data, ...current]);
      setNewUser({ username: '', email: '', password: '', role: 'RECEPTIONIST' });
    } catch (requestError: unknown) {
      const message = (
        requestError as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Could not create staff account.');
    } finally {
      setCreatingUser(false);
    }
  };

  useEffect(() => {
    if (user?.role !== 'ADMIN') return;

    let active = true;
    Promise.all([
      api.get<AdminDashboardStats>('/auth/admin/stats'),
      api.get<AdminUserItem[]>('/auth/admin/users'),
      api.get<LoginActivityItem[]>('/auth/admin/login-activities'),
    ])
      .then(([statsRes, usersRes, activitiesRes]) => {
        if (!active) return;
        setStats(statsRes.data);
        setUsers(usersRes.data);
        setLoginActivities(activitiesRes.data);
      })
      .catch(() => {
        if (active) setError('Failed to load admin users and login activity.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.role]);

  if (user?.role !== 'ADMIN') return <Navigate to="/" replace />;

  const cards = [
    { label: 'Registered Users', value: stats?.userCount ?? (loading ? '…' : 0) },
    { label: 'Recorded Sign-ins', value: stats?.loginActivityCount ?? (loading ? '…' : 0) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Admin Dashboard</h2>
        <p className="text-sm text-muted-foreground">Manage users and review successful sign-ins</p>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">{card.label}</p>
            <p className="mt-1.5 text-2xl font-semibold text-card-foreground">{card.value}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleCreateUser} className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <input
          aria-label="Username"
          placeholder="Username"
          autoComplete="username"
          required
          value={newUser.username}
          onChange={(event) => setNewUser((current) => ({ ...current, username: event.target.value }))}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
        />
        <input
          aria-label="Email"
          type="email"
          placeholder="Email"
          autoComplete="email"
          required
          value={newUser.email}
          onChange={(event) => setNewUser((current) => ({ ...current, email: event.target.value }))}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
        />
        <input
          aria-label="Temporary password"
          type="password"
          placeholder="Temporary password"
          autoComplete="new-password"
          minLength={8}
          required
          value={newUser.password}
          onChange={(event) => setNewUser((current) => ({ ...current, password: event.target.value }))}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
        />
        <select
          aria-label="Staff role"
          value={newUser.role}
          onChange={(event) => setNewUser((current) => ({ ...current, role: event.target.value as typeof current.role }))}
          className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
        >
          <option value="RECEPTIONIST">Receptionist</option>
          <option value="HOUSEKEEPING">Housekeeping</option>
          <option value="ADMIN">Admin</option>
        </select>
        <button
          type="submit"
          disabled={creatingUser}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {creatingUser ? 'Creating…' : 'Create staff account'}
        </button>
      </form>

      <div className="rounded-xl border border-border bg-card overflow-x-auto shadow-sm">
        <div className="border-b border-border px-4 py-3">
          <h3 className="font-medium text-card-foreground">Users</h3>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Username</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((adminUser) => (
              <tr key={adminUser.id}>
                <td className="px-4 py-3 font-medium text-foreground">{adminUser.username}</td>
                <td className="px-4 py-3 text-muted-foreground">{adminUser.email}</td>
                <td className="px-4 py-3 text-muted-foreground">{adminUser.role}</td>
              </tr>
            ))}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                  No users found.
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                  Loading users…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-x-auto shadow-sm">
        <div className="border-b border-border px-4 py-3">
          <h3 className="font-medium text-card-foreground">Recent Login Activity</h3>
          <p className="mt-1 text-xs text-muted-foreground">Successful sign-ins only</p>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Signed In</th>
              <th className="px-4 py-3">IP Address</th>
              <th className="px-4 py-3">User Agent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loginActivities.map((activity) => (
              <tr key={activity.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-foreground">{activity.username}</p>
                  <p className="text-xs text-muted-foreground">{activity.email}</p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(activity.loggedAt).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{activity.ipAddress}</td>
                <td className="max-w-xs truncate px-4 py-3 text-muted-foreground" title={activity.userAgent}>
                  {activity.userAgent}
                </td>
              </tr>
            ))}
            {!loading && loginActivities.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  No login activity recorded.
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  Loading login activity…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
