import { useEffect, useState } from 'react';
import { Calendar, LogIn, LogOut, DollarSign, Users, Bed, TrendingUp, BarChart3, CreditCard, Sparkles, Wrench } from 'lucide-react';
import { isAxiosError } from 'axios';
import api from '../services/api';
import RevenueTrendChart from '../components/RevenueTrendChart';
import type {
  DashboardStats,
  RoomStatus,
  MonthlyRevenueItem,
  ReservationTrendItem,
  RoomOccupancyItem,
  PaymentStatItem,
  RecentReservationItem,
  RecentActivityItem,
} from '../types/hostel';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState<MonthlyRevenueItem[]>([]);
  const [reservationTrends, setReservationTrends] = useState<ReservationTrendItem[]>([]);
  const [roomOccupancy, setRoomOccupancy] = useState<RoomOccupancyItem[]>([]);
  const [paymentStats, setPaymentStats] = useState<PaymentStatItem[]>([]);
  const [recentBookings, setRecentBookings] = useState<RecentReservationItem[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivityItem[]>([]);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const failedRequests: string[] = [];

    const load = async <T,>(
      section: string,
      request: Promise<{ data: T }>,
      setData: (data: T) => void,
    ) => {
      try {
        const { data } = await request;
        if (!cancelled) setData(data);
      } catch (error: unknown) {
        if (cancelled) return;

        const responseMessage = isAxiosError<{ message?: string | string[] }>(error)
          ? error.response?.data?.message
          : undefined;
        const detail = Array.isArray(responseMessage)
          ? responseMessage.join(', ')
          : responseMessage || (error instanceof Error ? error.message : 'Unknown error');
        failedRequests.push(`${section}: ${detail}`);
        console.error(`Failed to load dashboard ${section}`, error);
      }
    };

    void Promise.all([
      load('stats', api.get<DashboardStats>('/dashboard/stats'), setStats),
      load('monthly revenue', api.get<MonthlyRevenueItem[]>('/dashboard/monthly-revenue'), setMonthlyRevenue),
      load('reservation trends', api.get<ReservationTrendItem[]>('/dashboard/reservation-trends'), setReservationTrends),
      load('room occupancy', api.get<RoomOccupancyItem[]>('/dashboard/room-occupancy'), setRoomOccupancy),
      load('payment statistics', api.get<PaymentStatItem[]>('/dashboard/payment-statistics'), setPaymentStats),
      load('recent reservations', api.get<RecentReservationItem[]>('/dashboard/recent-reservations'), setRecentBookings),
      load('recent activities', api.get<RecentActivityItem[]>('/dashboard/recent-activities'), setRecentActivities),
    ]).then(() => {
      if (!cancelled && failedRequests.length > 0) {
        setLoadError(`Some dashboard data could not be loaded: ${failedRequests.join('; ')}`);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  const statCards = [
    { label: 'Total Rooms', value: stats?.totalRooms ?? 0, icon: Bed, color: 'text-blue-600' },
    { label: 'Available Rooms', value: stats?.availableRooms ?? 0, icon: LogIn, color: 'text-emerald-600' },
    { label: 'Occupied Rooms', value: stats?.occupiedRooms ?? 0, icon: Bed, color: 'text-amber-600' },
    { label: 'Reserved Rooms', value: stats?.reservedRooms ?? 0, icon: Calendar, color: 'text-blue-600' },
    { label: 'Cleaning', value: stats?.cleaningRooms ?? 0, icon: Sparkles, color: 'text-violet-600' },
    { label: 'Maintenance', value: stats?.maintenanceRooms ?? 0, icon: Wrench, color: 'text-rose-600' },
    { label: 'Total Guests', value: stats?.totalGuests ?? 0, icon: Users, color: 'text-purple-600' },
    { label: "Today's Check-ins", value: stats?.todayCheckIns ?? 0, icon: LogIn, color: 'text-emerald-600' },
    { label: "Today's Check-outs", value: stats?.todayCheckOuts ?? 0, icon: LogOut, color: 'text-rose-600' },
    { label: 'Total Revenue', value: `$${Number(stats?.totalRevenue ?? 0).toFixed(2)}`, icon: DollarSign, color: 'text-emerald-600' },
    { label: 'Total Collected', value: `$${Number(stats?.totalCollected ?? 0).toFixed(2)}`, icon: TrendingUp, color: 'text-blue-600' },
    { label: "Tonight's Occupancy", value: stats?.occupiedTonight ?? 0, icon: Bed, color: 'text-amber-600' },
    { label: 'Unpaid Balances', value: `$${Number(stats?.unpaidBalances ?? 0).toFixed(2)}`, icon: CreditCard, color: 'text-rose-600' },
  ];

  const badgeStyle: Record<RoomStatus, string> = {
    AVAILABLE: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    OCCUPIED: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
    MAINTENANCE: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
    RESERVED: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30',
    CLEANING: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
  };

  const renderMonthlyRevenueChart = () => {
    if (monthlyRevenue.length === 0) return <p className="text-center text-muted-foreground py-8">No data available</p>;

    return (
      <RevenueTrendChart
        periods={monthlyRevenue.map((item) => item.period)}
        series={[
          { name: 'Invoiced', values: monthlyRevenue.map((item) => Number(item.totalInvoiced)), color: 'var(--foreground)' },
          { name: 'Paid', values: monthlyRevenue.map((item) => Number(item.totalPaid)), color: 'var(--destructive)' },
        ]}
      />
    );
  };

  // Reservation Trends Chart
  const renderReservationTrendsChart = () => {
    if (reservationTrends.length === 0) return <p className="text-center text-muted-foreground py-8">No data available</p>;

    const maxCount = Math.max(...reservationTrends.flatMap(d => [d.pending, d.confirmed, d.checkedIn, d.checkedOut, d.canceled]));
    const chartHeight = 200;
    const barWidth = 12;
    const groupGap = 30;
    const startX = 40;
    const bottomY = chartHeight + 20;

    return (
      <div className="w-full h-70 relative">
        <svg width="100%" height="100%" viewBox={`0 0 ${reservationTrends.length * (5 * barWidth + groupGap) + 60} ${chartHeight + 60}`}>
          <line x1={40} y1={20} x2={40} y2={bottomY} stroke="currentColor" strokeWidth={1} opacity={0.3} />
          <line x1={40} y1={bottomY} x2={reservationTrends.length * (5 * barWidth + groupGap) + 40} y2={bottomY} stroke="currentColor" strokeWidth={1} opacity={0.3} />

          {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => (
            <text
              key={i}
              x={30}
              y={20 + (chartHeight * (1 - frac))}
              textAnchor="end"
              fontSize="10"
              fill="currentColor"
              opacity={0.6}
            >
              {Math.round(maxCount * frac)}
            </text>
          ))}

          {reservationTrends.map((data, index) => {
            const baseX = startX + index * (5 * barWidth + groupGap);
            const statuses = [
              { key: 'pending', value: data.pending, color: 'var(--muted-foreground)' },
              { key: 'confirmed', value: data.confirmed, color: 'var(--primary)' },
              { key: 'checkedIn', value: data.checkedIn, color: 'var(--chart-2)' },
              { key: 'checkedOut', value: data.checkedOut, color: 'var(--success)' },
              { key: 'canceled', value: data.canceled, color: 'var(--destructive)' },
            ];

            return (
              <g key={index}>
                {statuses.map((status, i) => {
                  const height = maxCount > 0 ? (status.value / maxCount) * chartHeight : 0;
                  const x = baseX + i * barWidth;
                  return (
                    <rect
                      key={status.key}
                      x={x}
                      y={bottomY - height}
                      width={barWidth - 2}
                      height={height}
                      fill={status.color}
                      opacity={0.8}
                      rx={1}
                    />
                  );
                })}
                <text
                  x={baseX + (5 * barWidth) / 2}
                  y={bottomY + 18}
                  textAnchor="middle"
                  fontSize="9"
                  fill="currentColor"
                  opacity={0.7}
                >
                  {data.period}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="flex justify-center gap-4 mt-2 text-xs flex-wrap">
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--muted-foreground)'}} /><span className="text-muted-foreground">Pending</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--primary)'}} /><span className="text-muted-foreground">Confirmed</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--chart-2)'}} /><span className="text-muted-foreground">Checked In</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--success)'}} /><span className="text-muted-foreground">Checked Out</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--destructive)'}} /><span className="text-muted-foreground">Canceled</span></div>
        </div>
      </div>
    );
  };

  // Room Occupancy Chart (pie-like or stacked bar)
  const renderRoomOccupancyChart = () => {
    if (roomOccupancy.length === 0) return <p className="text-center text-muted-foreground py-8">No data available</p>;

    return (
      <div className="w-full h-70 relative">
        <svg width="100%" height="100%" viewBox={`0 0 ${roomOccupancy.length * 100 + 20} 280`}>
          {roomOccupancy.map((data, index) => {
            const x = index * 100 + 40;
            const total = data.total;
            const available = data.available;
            const occupied = data.occupied;
            const reserved = data.reserved;
            const cleaning = data.cleaning;
            const maintenance = data.maintenance;
            const barWidth = 40;
            const barHeight = 180;

            return (
              <g key={index}>
                {/* Total bar background */}
                <rect
                  x={x}
                  y={30}
                  width={barWidth}
                  height={barHeight}
                  fill="var(--border)"
                  rx={2}
                />
                {/* Stacked segments - order from top to bottom: available, reserved, cleaning, occupied, maintenance */}
                {maintenance > 0 && (
                  <rect
                    x={x}
                    y={30}
                    width={barWidth}
                    height={(barHeight * maintenance) / total}
                    fill="var(--destructive)"
                    opacity={0.8}
                    rx={2}
                  />
                )}
                {occupied > 0 && (
                  <rect
                    x={x}
                    y={30 + (barHeight * maintenance) / total}
                    width={barWidth}
                    height={(barHeight * occupied) / total}
                    fill="var(--warning)"
                    opacity={0.8}
                    rx={2}
                  />
                )}
                {cleaning > 0 && (
                  <rect
                    x={x}
                    y={30 + (barHeight * (maintenance + occupied)) / total}
                    width={barWidth}
                    height={(barHeight * cleaning) / total}
                    fill="var(--chart-4)"
                    opacity={0.8}
                    rx={2}
                  />
                )}
                {reserved > 0 && (
                  <rect
                    x={x}
                    y={30 + (barHeight * (maintenance + occupied + cleaning)) / total}
                    width={barWidth}
                    height={(barHeight * reserved) / total}
                    fill="var(--primary)"
                    opacity={0.8}
                    rx={2}
                  />
                )}
                {available > 0 && (
                  <rect
                    x={x}
                    y={30 + (barHeight * (maintenance + occupied + cleaning + reserved)) / total}
                    width={barWidth}
                    height={(barHeight * available) / total}
                    fill="var(--success)"
                    opacity={0.8}
                    rx={2}
                  />
                )}
                {/* Room type label */}
                <text
                  x={x + barWidth / 2}
                  y={230}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                  opacity={0.7}
                  transform={`rotate(-30, ${x + barWidth / 2}, 230)`}
                >
                  {data.roomType}
                </text>
                {/* Counts */}
                <text
                  x={x + barWidth / 2}
                  y={250}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="bold"
                  fill="currentColor"
                >
                  {total}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="flex justify-center gap-4 mt-2 text-xs flex-wrap">
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--success)'}} /><span className="text-muted-foreground">Available</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--primary)'}} /><span className="text-muted-foreground">Reserved</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--chart-4)'}} /><span className="text-muted-foreground">Cleaning</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--warning)'}} /><span className="text-muted-foreground">Occupied</span></div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{backgroundColor: 'var(--destructive)'}} /><span className="text-muted-foreground">Maintenance</span></div>
        </div>
      </div>
    );
  };

  // Payment Statistics Chart
  const renderPaymentStatsChart = () => {
    if (paymentStats.length === 0) return <p className="text-center text-muted-foreground py-8">No data available</p>;

    const totalCount = paymentStats.reduce((sum, d) => sum + d.count, 0);
    if (totalCount === 0) return <p className="text-center text-muted-foreground py-8">No data available</p>;

    const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--success)', 'var(--warning)', 'var(--destructive)'];

    // Calculate pie slices
    const slices = paymentStats.map((data, index) => {
      const angle = (data.count / totalCount) * 360;
      return { data, index, angle };
    });

    return (
      <div className="w-full h-70 relative">
        <svg width="100%" height="100%" viewBox="0 0 300 280">
          <g transform="translate(150, 140)">
            {(() => {
              let currentAngle = -90;
              return slices.map(({ data, index, angle }) => {
                const startAngle = currentAngle;
                const endAngle = currentAngle + angle;
                currentAngle = endAngle;
                const largeArc = angle > 180 ? 1 : 0;
                const color = colors[index % colors.length];

                const startX = Math.cos((startAngle * Math.PI) / 180) * 100;
                const startY = Math.sin((startAngle * Math.PI) / 180) * 100;
                const endX = Math.cos((endAngle * Math.PI) / 180) * 100;
                const endY = Math.sin((endAngle * Math.PI) / 180) * 100;

                if (angle >= 360) {
                  return (
                    <circle
                      key={data.method}
                      cx={0}
                      cy={0}
                      r={100}
                      fill={color}
                      opacity={0.8}
                      stroke="white"
                      strokeWidth={2}
                    />
                  );
                }

                return (
                  <path
                    key={data.method}
                    d={`M 0 0 L ${startX} ${startY} A 100 100 0 ${largeArc} 1 ${endX} ${endY} Z`}
                    fill={color}
                    opacity={0.8}
                    stroke="white"
                    strokeWidth={2}
                  />
                );
              });
            })()}
          </g>
        </svg>
        <div className="flex justify-center gap-4 mt-2 text-xs flex-wrap">
          {paymentStats.map((data, index) => (
            <div key={data.method} className="flex items-center gap-1">
              <div className="w-3 h-3 rounded" style={{backgroundColor: colors[index % colors.length]}} />
              <span className="text-muted-foreground">{data.method} (${Number(data.total).toFixed(2)})</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Dashboard</h2>
        <p className="text-sm text-muted-foreground">Real-time overview of hostel operations and revenue</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Revenue figures reflect invoice ledger entries, including development simulations; they are not provider confirmations.
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-600 dark:text-rose-300"
        >
          <p>{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoadError('');
              setRetryCount((count) => count + 1);
            }}
            className="font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">{card.label}</p>
              <card.icon className="w-5 h-5" style={{color: `var(--${card.color.replace('text-', '')})`}} />
            </div>
            <p className="mt-1.5 text-2xl font-semibold text-card-foreground">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Monthly Revenue & Reservation Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="text-base font-medium text-card-foreground mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Monthly Revenue
          </h3>
          {renderMonthlyRevenueChart()}
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="text-base font-medium text-card-foreground mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Reservation Trends
          </h3>
          {renderReservationTrendsChart()}
        </div>
      </div>

      {/* Charts Row 2: Room Occupancy & Payment Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="text-base font-medium text-card-foreground mb-4 flex items-center gap-2">
            <Bed className="w-4 h-4" />
            Room Occupancy by Type
          </h3>
          {renderRoomOccupancyChart()}
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="text-base font-medium text-card-foreground mb-4 flex items-center gap-2">
            <CreditCard className="w-4 h-4" />
            Payment Statistics
          </h3>
          {renderPaymentStatsChart()}
        </div>
      </div>

      {/* Recent Bookings & Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="text-base font-medium text-card-foreground mb-4">Recent Bookings</h3>
          <div className="rounded-lg border border-border bg-background overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentBookings.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No recent reservations</td></tr>
                ) : (
                  recentBookings.map((bk) => (
                    <tr key={bk.id} className="hover:bg-accent/50">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{bk.id}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{bk.guestName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{bk.roomNumber} · {bk.roomTypeName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{bk.checkIn.slice(0, 10)} → {bk.checkOut.slice(0, 10)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeStyle[bk.status as RoomStatus] || 'bg-muted text-muted-foreground border-border'}`}>
                          {bk.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="text-base font-medium text-card-foreground mb-4">Recent Activities</h3>
          <div className="space-y-3">
            {recentActivities.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No recent activities</p>
            ) : (
              recentActivities.map((activity, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg hover:bg-accent/50 transition">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    {activity.type === 'reservation' && <Calendar className="w-4 h-4 text-primary" />}
                    {activity.type === 'payment' && <DollarSign className="w-4 h-4 text-emerald-600" />}
                    {activity.type === 'guest' && <Users className="w-4 h-4 text-purple-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{activity.description}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(activity.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}