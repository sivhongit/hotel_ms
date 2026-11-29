import { useEffect, useState, type FormEvent } from 'react';
import { BarChart3, CalendarRange, CircleDollarSign, DoorOpen, Users } from 'lucide-react';
import api from '../services/api';
import RevenueTrendChart from '../components/RevenueTrendChart';
import type { ReservationStatus, ReportsOverview, RevenueTrendItem } from '../types/hostel';

function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDefaultRange() {
  const today = toDateInputValue(new Date());
  return { from: `${today.slice(0, 8)}01`, to: today };
}

function formatCurrency(value: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));
}

interface ChartDatum {
  label: string;
  value: number;
  color: string;
}

function DonutChart({ data, total, title }: { data: ChartDatum[]; total: number; title: string }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const segments = data.map((item, index) => {
    const length = total > 0 ? (item.value / total) * circumference : 0;
    const precedingValue = data
      .slice(0, index)
      .reduce((sum, precedingItem) => sum + precedingItem.value, 0);
    const offset = total > 0 ? (precedingValue / total) * circumference : 0;
    return { ...item, length, offset };
  });

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
      <svg
        viewBox="0 0 100 100"
        className="size-32 shrink-0"
        role="img"
        aria-label={`${title}: ${data.map(({ label, value }) => `${label} ${value}`).join(', ')}`}
      >
        <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="13" className="text-muted/60" />
        {segments.map((segment) =>
          segment.value > 0 ? (
            <circle
              key={segment.label}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth="13"
              strokeDasharray={`${segment.length} ${circumference - segment.length}`}
              strokeDashoffset={-segment.offset}
              transform="rotate(-90 50 50)"
            />
          ) : null,
        )}
        <text x="50" y="47" textAnchor="middle" className="fill-card-foreground text-[17px] font-semibold">
          {total}
        </text>
        <text x="50" y="61" textAnchor="middle" className="fill-muted-foreground text-[7px]">
          {title}
        </text>
      </svg>
      <ul className="w-full space-y-2">
        {data.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-card-foreground">
              {item.value}
              <span className="ml-1 text-muted-foreground">
                ({total ? Math.round((item.value / total) * 100) : 0}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FinancialBarChart({ data }: { data: ChartDatum[] }) {
  const maxValue = Math.max(...data.map((item) => item.value), 0);

  return (
    <div
      role="img"
      aria-label={`Invoice financials: ${data.map(({ label, value }) => `${label} ${formatCurrency(String(value))}`).join(', ')}`}
      className="space-y-5"
    >
      {data.map((item) => {
        const width = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
        return (
          <div key={item.label}>
            <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
              <span className="text-muted-foreground">{item.label}</span>
              <span className="font-medium tabular-nums text-card-foreground">
                {formatCurrency(String(item.value))}
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-[width]"
                style={{ width: `${width}%`, backgroundColor: item.color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ReportsPage() {
  const [defaultRange] = useState(getDefaultRange);
  const [from, setFrom] = useState(defaultRange.from);
  const [to, setTo] = useState(defaultRange.to);
  const [allTime, setAllTime] = useState(true);
  const [report, setReport] = useState<ReportsOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revenueTrends, setRevenueTrends] = useState<RevenueTrendItem[]>([]);
  const [revenuePeriod, setRevenuePeriod] = useState<'daily' | 'weekly' | 'monthly' | 'annual'>('monthly');
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [revenueError, setRevenueError] = useState('');

  const fetchReport = async (startDate?: string, endDate?: string) => {
    const { data } = await api.get<ReportsOverview>('/reports/overview', {
      params: startDate && endDate ? { from: startDate, to: endDate } : undefined,
    });
    setReport(data);
  };

  useEffect(() => {
    let active = true;

    api
      .get<ReportsOverview>('/reports/overview')
      .then(({ data }) => {
        if (active) setReport(data);
      })
      .catch(() => {
        if (active) setError('Failed to load the report.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    api
      .get<RevenueTrendItem[]>('/reports/revenue-trends', { params: { period: revenuePeriod } })
      .then(({ data }) => {
        if (active) setRevenueTrends(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message = (err as { response?: { data?: { message?: string | string[] } } })?.response
          ?.data?.message;
        setRevenueError(
          Array.isArray(message) ? message.join(', ') : message || 'Failed to load revenue trends.',
        );
      })
      .finally(() => {
        if (active) setRevenueLoading(false);
      });

    return () => {
      active = false;
    };
  }, [revenuePeriod]);

  const handleGenerateReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await fetchReport(allTime ? undefined : from, allTime ? undefined : to);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string | string[] } } })?.response
        ?.data?.message;
      setError(Array.isArray(message) ? message.join(', ') : message || 'Failed to generate the report.');
    } finally {
      setLoading(false);
    }
  };

  const bookingStatusStyles: Record<ReservationStatus, string> = {
    PENDING: 'bg-slate-500/10 text-slate-600 dark:bg-slate-400 dark:text-slate-300 border-slate-500/20',
    CONFIRMED: 'bg-primary/10 text-primary border-primary/20',
    CHECKED_IN: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20',
    CHECKED_OUT: 'bg-muted text-muted-foreground border-border',
    CANCELED: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20',
  };

  const bookingChartData: ChartDatum[] = report
    ? [
      { label: 'Pending', value: report.reservations.pending, color: '#94a3b8' },
        { label: 'Confirmed', value: report.reservations.confirmed, color: '#f97316' },
        { label: 'Checked in', value: report.reservations.checkedIn, color: '#10b981' },
        { label: 'Checked out', value: report.reservations.checkedOut, color: '#64748b' },
        { label: 'Canceled', value: report.reservations.canceled, color: '#f43f5e' },
      ]
    : [];
  const invoiceChartData: ChartDatum[] = report
    ? [
        { label: 'Pending', value: report.invoices.pending, color: '#f43f5e' },
        { label: 'Partial', value: report.invoices.partial, color: '#f59e0b' },
        { label: 'Completed', value: report.invoices.completed, color: '#10b981' },
      ]
    : [];
  const financialChartData: ChartDatum[] = report
    ? [
        { label: 'Invoiced', value: Number(report.invoices.totalAmount), color: '#f97316' },
        { label: 'Paid', value: Number(report.invoices.paidAmount), color: '#10b981' },
        { label: 'Outstanding', value: Number(report.invoices.outstandingAmount), color: '#f59e0b' },
      ]
    : [];

  const reportIsAllTime = report?.from === null && report?.to === null;
  const cards = report
    ? [
        {
          label: 'Reservations',
          value: report.reservations.total,
          icon: CalendarRange,
          detail: reportIsAllTime ? 'All reservation check-ins' : 'Check-ins in selected period',
        },
        {
          label: 'Available Rooms',
          value: `${report.rooms.available} / ${report.rooms.total}`,
          icon: DoorOpen,
          detail: 'Current room status',
        },
        {
          label: 'Occupied Rooms',
          value: report.rooms.occupied,
          icon: Users,
          detail: 'Current room status',
        },
        {
          label: 'Invoiced',
          value: formatCurrency(report.invoices.totalAmount),
          icon: CircleDollarSign,
          detail: `${report.invoices.count} invoices`,
        },
        {
          label: 'Paid to Date',
          value: formatCurrency(report.invoices.paidAmount),
          icon: CircleDollarSign,
          detail: reportIsAllTime ? 'Across all reservations' : 'For stays checking in in this period',
        },
        {
          label: 'Outstanding',
          value: formatCurrency(report.invoices.outstandingAmount),
          icon: CircleDollarSign,
          detail: 'Remaining invoice balances',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Reports</h2>
        <p className="text-sm text-muted-foreground">
          Review reservations, current room availability, and invoice totals
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Payment figures reflect invoice ledger entries, including development simulations and historical unverified balances; they are not provider confirmations.
        </p>
      </div>

      <form
        onSubmit={handleGenerateReport}
        className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-5 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div className="sm:col-span-3">
          <label className="inline-flex items-center gap-2 text-sm text-card-foreground">
            <input
              type="checkbox"
              checked={allTime}
              onChange={(event) => setAllTime(event.target.checked)}
            />
            All-time totals
          </label>
        </div>
        <div>
          <label htmlFor="report-from" className="mb-1 block text-xs text-muted-foreground">
            Check-in from
          </label>
          <input
            id="report-from"
            type="date"
            value={from}
            max={to}
            onChange={(event) => setFrom(event.target.value)}
            required={!allTime}
            disabled={allTime}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>
        <div>
          <label htmlFor="report-to" className="mb-1 block text-xs text-muted-foreground">
            Check-in to
          </label>
          <input
            id="report-to"
            type="date"
            value={to}
            min={from}
            onChange={(event) => setTo(event.target.value)}
            required={!allTime}
            disabled={allTime}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
        >
          <BarChart3 size={16} aria-hidden="true" />
          {loading ? 'Loading…' : 'Generate Report'}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading && !report ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading report…</p>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map(({ label, value, icon: Icon, detail }) => (
              <section key={label} className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="mt-1.5 text-2xl font-semibold text-card-foreground">{value}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>
                  </div>
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                </div>
              </section>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h3 className="font-medium text-card-foreground">Reservation Status</h3>
              <p className="mb-4 mt-1 text-xs text-muted-foreground">
                {reportIsAllTime ? 'Distribution across all reservations' : 'Distribution for selected check-in dates'}
              </p>
              <DonutChart
                data={bookingChartData}
                total={report.reservations.total}
                title="Reservations"
              />
            </section>
            <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h3 className="font-medium text-card-foreground">Invoice Status</h3>
              <p className="mb-4 mt-1 text-xs text-muted-foreground">
                {reportIsAllTime ? 'Payment status across all stays' : 'Payment status for selected stays'}
              </p>
              <DonutChart
                data={invoiceChartData}
                total={report.invoices.count}
                title="Invoices"
              />
            </section>
            <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h3 className="font-medium text-card-foreground">Invoice Financials</h3>
              <p className="mb-4 mt-1 text-xs text-muted-foreground">Charges and payments to date</p>
              <FinancialBarChart data={financialChartData} />
            </section>
          </div>

          <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-medium text-card-foreground">Revenue Trends</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Invoiced, paid, and outstanding amounts by period
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={revenuePeriod}
                  onChange={(e) => {
                    setRevenueError('');
                    setRevenueLoading(true);
                    setRevenuePeriod(e.target.value as 'daily' | 'weekly' | 'monthly' | 'annual');
                  }}
                  className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm text-foreground"
                >
                  <option value="daily">Daily (30 days)</option>
                  <option value="weekly">Weekly (12 weeks)</option>
                  <option value="monthly">Monthly (12 months)</option>
                  <option value="annual">Annual (5 years)</option>
                </select>
              </div>
            </div>
            {revenueError ? (
              <p role="alert" className="py-8 text-center text-sm text-destructive">
                {revenueError}
              </p>
            ) : revenueLoading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Loading revenue trends…</p>
            ) : revenueTrends.length > 0 ? (
              <RevenueTrendChart
                periods={revenueTrends.map((item) => item.period)}
                series={[
                  { name: 'Invoiced', values: revenueTrends.map((item) => Number(item.totalAmount)), color: 'var(--foreground)' },
                  { name: 'Paid', values: revenueTrends.map((item) => Number(item.paidAmount)), color: 'var(--destructive)' },
                  { name: 'Outstanding', values: revenueTrends.map((item) => Number(item.outstandingAmount)), color: 'var(--primary)' },
                ]}
              />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">No revenue data available for this period.</p>
            )}
          </section>

          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="border-b border-border p-5">
              <h3 className="font-medium text-card-foreground">
                {reportIsAllTime ? 'All Reservations' : 'Reservations in Period'}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Showing up to 100 reservations, ordered by check-in date
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Guest</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {report.recentReservations.map((reservation) => (
                    <tr key={reservation.id} className="hover:bg-accent/50">
                      <td className="px-4 py-3 font-medium text-foreground">{reservation.guestName}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        Room {reservation.roomNumber} · {reservation.roomTypeName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {reservation.checkIn.slice(0, 10)} → {reservation.checkOut.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs ${bookingStatusStyles[reservation.status]}`}
                        >
                          {reservation.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {report.recentReservations.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        {reportIsAllTime ? 'No reservations found.' : 'No reservations start in this date range.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <p className="text-xs text-muted-foreground">
            Room availability is a current snapshot. Invoice amounts include totals and payments to date for
            {reportIsAllTime
              ? 'all reservations'
              : 'reservations whose check-in date falls in the selected range'}
            ; payment transactions are not tracked separately.
          </p>
        </>
      ) : null}
    </div>
  );
}
