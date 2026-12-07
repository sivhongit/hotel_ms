import { type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom';
import {
  BedDouble,
  LayoutDashboard,
  CalendarCheck,
  Users,
  Receipt,
  BarChart3,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { useTheme } from './hooks/useTheme';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ReservationsPage from './pages/ReservationsPage';
import BookingsPage from './pages/BookingsPage';
import GuestsPage from './pages/GuestsPage';
import BillingPage from './pages/BillingPage';
import AdminPage from './pages/AdminPage';
import RoomsPage from './pages/RoomsPage';
import ReportsPage from './pages/ReportsPage';
import HousekeepingPage from './pages/HousekeepingPage';
import StaffHeader from './components/StaffHeader';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/rooms', label: 'Rooms', icon: BedDouble, end: false },
  { to: '/reservations', label: 'Reservations', icon: CalendarCheck, end: false },
  { to: '/guests', label: 'Guests', icon: Users, end: false },
  { to: '/billing', label: 'Billing', icon: Receipt, end: false },
  { to: '/reports', label: 'Reports', icon: BarChart3, end: false },
];

const housekeepingNavItems = [
  { to: '/housekeeping', label: 'Housekeeping', icon: Sparkles, end: true },
];

function ProtectedLayout({
  children,
  allowedRoles = ['ADMIN', 'RECEPTIONIST'],
}: {
  children: ReactNode;
  allowedRoles?: Array<'ADMIN' | 'RECEPTIONIST' | 'HOUSEKEEPING'>;
}) {
  const { token, user, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (!user || !allowedRoles.includes(user.role as (typeof allowedRoles)[number])) {
    const destination = user?.role === 'HOUSEKEEPING' ? '/housekeeping' : '/login';
    return <Navigate to={destination} replace />;
  }
  const visibleNavItems = [
    ...(user.role === 'HOUSEKEEPING'
      ? housekeepingNavItems
      : [...navItems, ...(user.role === 'ADMIN' ? housekeepingNavItems : [])]),
    ...(user.role === 'ADMIN' ? [{ to: '/admin', label: 'Admin', icon: ShieldCheck, end: false }] : []),
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:h-screen md:overflow-hidden md:flex-row">
      <aside className="w-full border-b border-border bg-sidebar p-4 md:h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2.5">
              <BedDouble className="w-5 h-5 text-primary" />
              <span className="font-semibold tracking-tight">Hostel MS</span>
            </div>
            <button
              onClick={toggleTheme}
              title="Toggle theme"
              aria-label="Toggle theme"
              className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
            >
              {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
            </button>
          </div>

          <nav className="space-y-1">
            {visibleNavItems.map(
              ({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-primary/10 text-primary border-primary/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent/60 border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
              ),
            )}
          </nav>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:h-screen md:min-h-0">
        <StaffHeader
          searchItems={visibleNavItems.map(({ to, label }) => ({ to, label }))}
          onLogout={logout}
        />
        <main className="min-w-0 flex-1 p-4 sm:p-6 md:min-h-0 md:overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<Navigate to="/login" replace />} />
          <Route
            path="/"
            element={
              <ProtectedLayout>
                <DashboardPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/reservations"
            element={
              <ProtectedLayout>
                <ReservationsPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedLayout>
                <BookingsPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/rooms"
            element={
              <ProtectedLayout>
                <RoomsPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/guests"
            element={
              <ProtectedLayout>
                <GuestsPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/billing"
            element={
              <ProtectedLayout>
                <BillingPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedLayout>
                <ReportsPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedLayout>
                <AdminPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/housekeeping"
            element={
              <ProtectedLayout allowedRoles={['ADMIN', 'HOUSEKEEPING']}>
                <HousekeepingPage />
              </ProtectedLayout>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
