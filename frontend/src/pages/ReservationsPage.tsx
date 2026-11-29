import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { X, Search, Filter, User, CreditCard, Phone, Mail } from 'lucide-react';
import api from '../services/api';
import type { ReservationItem, ReservationStatus, GuestItem, RoomItem, InvoiceItem, PaymentMethod } from '../types/hostel';

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);

  const [guestId, setGuestId] = useState<string>('');
  const [roomId, setRoomId] = useState<string>('');
  const [checkIn, setCheckIn] = useState<string>('2026-11-23');
  const [checkOut, setCheckOut] = useState<string>('2026-11-25');

  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [checkoutReservation, setCheckoutReservation] = useState<ReservationItem | null>(null);
  const [checkoutAmount, setCheckoutAmount] = useState('0.00');
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [paymentFollowUpReservationId, setPaymentFollowUpReservationId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | 'ALL'>('ALL');
  const [viewingGuestId, setViewingGuestId] = useState<number | null>(null);
  const [viewingPaymentReservationId, setViewingPaymentReservationId] = useState<number | null>(null);
  const [guestInfo, setGuestInfo] = useState<GuestItem | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<InvoiceItem | null>(null);

  const filteredReservations = reservations.filter((res) => {
    const matchesSearch = !searchQuery ||
      String(res.id).includes(searchQuery) ||
      res.guestName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.roomNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || res.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleViewGuest = async (guestId: number) => {
    try {
      const { data } = await api.get<GuestItem>(`/guests/${guestId}`);
      setGuestInfo(data);
      setViewingGuestId(guestId);
    } catch {
      setError('Failed to load guest information.');
    }
  };

  const handleViewPayment = async (reservationId: number) => {
    try {
      const { data } = await api.get<InvoiceItem[]>('/invoices');
      const invoice = data.find((item) => item.reservationId === reservationId);
      if (!invoice) {
        setError(`No invoice found for reservation #${reservationId}.`);
        return;
      }
      setPaymentInfo(invoice);
      setViewingPaymentReservationId(reservationId);
    } catch {
      setError('Failed to load payment information.');
    }
  };

  const closeGuestInfo = () => {
    setViewingGuestId(null);
    setGuestInfo(null);
  };

  const closePaymentInfo = () => {
    setViewingPaymentReservationId(null);
    setPaymentInfo(null);
  };

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get<ReservationItem[]>('/reservations'),
      api.get<GuestItem[]>('/guests'),
      api.get<RoomItem[]>('/dashboard/rooms'),
    ])
      .then(([reservationsRes, guestsRes, roomsRes]) => {
        if (!active) return;

        setReservations(reservationsRes.data);
        setGuests(guestsRes.data);
        setRooms(roomsRes.data);

        if (guestsRes.data.length > 0) {
          setGuestId((current) => current || String(guestsRes.data[0].id));
        }
        const firstAvailable = roomsRes.data.find((room) => room.status === 'AVAILABLE') || roomsRes.data[0];
        if (firstAvailable) {
          setRoomId((current) => current || String(firstAvailable.id));
        }
      })
      .catch(() => {
        if (active) setError('Failed to load reservations data.');
      });

    return () => {
      active = false;
    };
  }, []);

  const loadData = async () => {
    try {
      const [reservationsRes, guestsRes, roomsRes] = await Promise.all([
        api.get<ReservationItem[]>('/reservations'),
        api.get<GuestItem[]>('/guests'),
        api.get<RoomItem[]>('/dashboard/rooms'),
      ]);
      setReservations(reservationsRes.data);
      setGuests(guestsRes.data);
      setRooms(roomsRes.data);

      if (guestsRes.data.length > 0 && !guestId) {
        setGuestId(String(guestsRes.data[0].id));
      }
      const firstAvailable = roomsRes.data.find((room) => room.status === 'AVAILABLE') || roomsRes.data[0];
      if (firstAvailable && !roomId) {
        setRoomId(String(firstAvailable.id));
      }
    } catch {
      setError('Failed to load reservations data.');
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);
    try {
      await api.post('/reservations', {
        guestId: Number(guestId),
        roomId: Number(roomId),
        checkIn,
        checkOut,
      });
      setPaymentFollowUpReservationId(null);
      setMessage('Reservation created.');
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string | string[] } } })?.response?.data
        ?.message || 'Could not create reservation (check for date overlap or room availability).';
      setError(Array.isArray(msg) ? msg.join(', ') : String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: number, status: ReservationStatus) => {
    setMessage('');
    setError('');
    setPaymentFollowUpReservationId(null);
    if (status === 'CHECKED_OUT') {
      const reservation = reservations.find((item) => item.id === id);
      if (!reservation) {
        setError(`Could not find reservation #${id}. Refresh the page and try again.`);
        return;
      }
      const balance = Math.max(
        0,
        Number(reservation.invoiceTotal) -
          Number(reservation.invoicePaid) -
          Number(reservation.invoicePending || 0),
      );
      setCheckoutReservation(reservation);
      setCheckoutAmount(balance.toFixed(2));
      setCheckoutPaymentMethod('');
      setCheckoutError('');
      return;
    }

    try {
      await api.patch(`/reservations/${id}/status`, { status });
      setMessage(`Reservation #${id} updated to ${status}.`);
      await loadData();
    } catch {
      setError(`Failed to update reservation #${id} status.`);
    }
  };

  const handleCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!checkoutReservation) return;

    setCheckoutError('');
    setCheckoutSubmitting(true);
    const balanceBefore = Math.max(
      0,
      Number(checkoutReservation.invoiceTotal) - Number(checkoutReservation.invoicePaid),
    );
    const amount = Number(checkoutAmount);
    const balanceAfter = Math.max(0, balanceBefore - amount);

    try {
      await api.patch(`/reservations/${checkoutReservation.id}/status`, {
        status: 'CHECKED_OUT',
        amount,
        paymentMethod: checkoutPaymentMethod,
      });
      setCheckoutReservation(null);
      setPaymentFollowUpReservationId(balanceAfter > 0.009 ? checkoutReservation.id : null);
      setMessage(
        amount > 0
          ? `Reservation #${checkoutReservation.id} checked out. Simulated payment of $${amount.toFixed(2)} marked Paid in development only; no real payment was processed.`
          : balanceBefore > 0
            ? `Reservation #${checkoutReservation.id} checked out without payment. $${balanceBefore.toFixed(2)} remains due.`
            : `Reservation #${checkoutReservation.id} checked out. Its invoice was already paid.`,
      );
      await loadData();
    } catch (err: unknown) {
      const responseMessage = (
        err as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      setCheckoutError(
        Array.isArray(responseMessage)
          ? responseMessage.join(', ')
          : responseMessage || 'Could not complete checkout.',
      );
    } finally {
      setCheckoutSubmitting(false);
    }
  };

  const statusStyles: Record<ReservationStatus, string> = {
    PENDING: 'bg-slate-500/15 text-slate-600 dark:bg-slate-400 dark:text-slate-300 border-slate-500/30',
    CONFIRMED: 'bg-primary/15 text-primary border-primary/30',
    CHECKED_IN: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    CHECKED_OUT: 'bg-muted text-muted-foreground border-border',
    CANCELED: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  };

  const checkoutBalance = checkoutReservation
    ? Math.max(0, Number(checkoutReservation.invoiceTotal) - Number(checkoutReservation.invoicePaid))
    : 0;
  const checkoutAvailableBalance = checkoutReservation
    ? Math.max(0, checkoutBalance - Number(checkoutReservation.invoicePending || 0))
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Reservations</h2>
        <p className="text-sm text-muted-foreground">Reserve private rooms and manage check-ins or check-outs</p>
      </div>

      {message && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-600 dark:text-emerald-300">
          <span>{message}</span>
          {paymentFollowUpReservationId !== null && (
            <Link
              to={`/billing?reservationId=${paymentFollowUpReservationId}`}
              className="font-semibold underline underline-offset-2"
            >
              Record payment in Billing
            </Link>
          )}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="min-w-0 rounded-xl border border-border bg-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end shadow-sm"
      >
        <div className="min-w-0">
          <label className="block text-xs text-muted-foreground mb-1">Guest</label>
          <select
            value={guestId}
            onChange={(e) => setGuestId(e.target.value)}
            required
            className="min-w-0 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          >
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {g.firstName} {g.lastName} ({g.idNumber})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label className="block text-xs text-muted-foreground mb-1">Room</label>
          <select
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            required
            className="min-w-0 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          >
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                Rm {room.roomNumber} · {room.roomTypeName} ({room.status})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label className="block text-xs text-muted-foreground mb-1">Check-In</label>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            required
            className="min-w-0 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <div className="min-w-0">
          <label className="block text-xs text-muted-foreground mb-1">Check-Out</label>
          <input
            type="date"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            required
            className="min-w-0 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-w-0 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-60 text-primary-foreground font-medium px-4 py-2 text-sm transition cursor-pointer"
        >
          {submitting ? 'Saving...' : 'Create Reservation'}
        </button>
      </form>

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by ID, guest, room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-input bg-background pl-10 pr-4 py-2 text-sm text-foreground"
          />
        </div>
        <div className="relative w-full sm:w-48">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ReservationStatus | 'ALL')}
            className="w-full rounded-lg border border-input bg-background pl-10 pr-10 py-2 text-sm text-foreground appearance-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="CHECKED_OUT">Checked Out</option>
            <option value="CANCELED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Room</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredReservations.map((res) => (
              <tr key={res.id} className="hover:bg-accent/50">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{res.id}</td>
                <td className="px-4 py-3 font-medium text-foreground">{res.guestName}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  Rm {res.roomNumber} · {res.roomTypeName} ({res.bedCount} {res.bedCount === 1 ? 'bed' : 'beds'})
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {res.checkIn.slice(0, 10)} → {res.checkOut.slice(0, 10)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      statusStyles[res.status] || ''
                    }`}
                  >
                    {res.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    onClick={() => handleViewGuest(res.guestId)}
                    className="text-primary hover:underline text-xs"
                    title="View guest details"
                  >
                    <User className="inline w-3 h-3 mr-1" />
                    {res.guestName}
                  </button>
                  <button
                    onClick={() => handleViewPayment(res.id)}
                    className="text-primary hover:underline text-xs"
                    title="View payment info"
                  >
                    <CreditCard className="inline w-3 h-3 mr-1" />
                    Payment
                  </button>
                  {res.status === 'CONFIRMED' && (
                    <button
                      onClick={() => handleStatusChange(res.id, 'CHECKED_IN')}
                      className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Check In
                    </button>
                  )}
                  {res.status === 'PENDING' && (
                    <button
                      onClick={() => handleStatusChange(res.id, 'CONFIRMED')}
                      className="rounded-md bg-primary/15 border border-primary/30 px-2.5 py-1 text-xs text-primary hover:bg-primary/25 cursor-pointer"
                    >
                      Confirm
                    </button>
                  )}
                  {res.status === 'CHECKED_IN' && (
                    <button
                      onClick={() => handleStatusChange(res.id, 'CHECKED_OUT')}
                      className="rounded-md bg-primary/15 border border-primary/30 px-2.5 py-1 text-xs text-primary hover:bg-primary/25 cursor-pointer"
                    >
                      Check Out
                    </button>
                  )}
                  {(res.status === 'CONFIRMED' || res.status === 'CHECKED_IN') && (
                    <button
                      onClick={() => handleStatusChange(res.id, 'CANCELED')}
                      className="rounded-md bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 text-xs text-rose-600 dark:text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {checkoutReservation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close checkout confirmation"
            disabled={checkoutSubmitting}
            onClick={() => setCheckoutReservation(null)}
            className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
            className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3 id="checkout-title" className="font-semibold text-card-foreground">
                  Confirm Check Out
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Review the invoice and record a development-simulated payment if applicable.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close checkout confirmation"
                disabled={checkoutSubmitting}
                onClick={() => setCheckoutReservation(null)}
                className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-50"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {checkoutError && (
              <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {checkoutError}
              </div>
            )}

            <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              Simulation only: no payment provider is connected and no real money is processed. A submitted amount is marked Paid only in this development ledger.
            </div>

            <div className="mb-5 rounded-lg border border-border bg-background p-4">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Guest</span>
                <span className="font-medium text-foreground">{checkoutReservation.guestName}</span>
              </div>
              <div className="mt-2 flex justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Room</span>
                <span className="font-medium text-foreground">
                  {checkoutReservation.roomNumber} · {checkoutReservation.roomTypeName}
                </span>
              </div>
              <div className="mt-3 flex justify-between border-t border-border pt-3 text-sm">
                <span className="text-muted-foreground">Invoice total</span>
                <span className="tabular-nums text-foreground">
                  ${Number(checkoutReservation.invoiceTotal).toFixed(2)}
                </span>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-muted-foreground">Previously recorded paid</span>
                <span className="tabular-nums text-foreground">
                  ${Number(checkoutReservation.invoicePaid).toFixed(2)}
                </span>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-muted-foreground">Pending payments</span>
                <span className="tabular-nums text-amber-600 dark:text-amber-300">
                  ${Number(checkoutReservation.invoicePending || 0).toFixed(2)}
                </span>
              </div>
              <div className="mt-2 flex justify-between text-sm font-semibold">
                <span className="text-foreground">Balance due</span>
                <span className="tabular-nums text-foreground">${checkoutBalance.toFixed(2)}</span>
              </div>
              <div className="mt-2 flex justify-between text-xs">
                <span className="text-muted-foreground">Available for a new payment</span>
                <span className="tabular-nums text-foreground">${checkoutAvailableBalance.toFixed(2)}</span>
              </div>
            </div>

            <form onSubmit={handleCheckout}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="checkout-amount" className="mb-1.5 block text-xs text-muted-foreground">
                    Payment now ($)
                  </label>
                  <input
                    id="checkout-amount"
                    type="number"
                    min="0"
                    max={checkoutAvailableBalance.toFixed(2)}
                    step="0.01"
                    value={checkoutAmount}
                    onChange={(event) => setCheckoutAmount(event.target.value)}
                    required
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-payment-method"
                    className="mb-1.5 block text-xs text-muted-foreground"
                  >
                    Payment method
                  </label>
                  <select
                    id="checkout-payment-method"
                    value={checkoutPaymentMethod}
                    onChange={(event) => setCheckoutPaymentMethod(event.target.value as PaymentMethod)}
                    disabled={Number(checkoutAmount) <= 0}
                    required={Number(checkoutAmount) > 0}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground disabled:opacity-60"
                  >
                    <option value="" disabled>
                      Select a method
                    </option>
                    <option value="CASH">Cash</option>
                    <option value="CREDIT_DEBIT_CARD">Credit/Debit Card</option>
                    <option value="ABA_PAY">ABA Pay</option>
                    <option value="VISA_MASTERCARD">Visa/Mastercard</option>
                  </select>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Enter a simulated payment amount. You can enter a partial amount or $0.00; any remaining balance stays due.
              </p>
              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  disabled={checkoutSubmitting}
                  onClick={() => setCheckoutReservation(null)}
                  className="rounded-lg border border-border px-4 py-2 text-sm text-foreground transition hover:bg-accent disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={checkoutSubmitting}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
                >
                  {checkoutSubmitting
                    ? 'Processing…'
                    : Number(checkoutAmount) > 0
                      ? 'Simulate Paid & Check Out'
                      : 'Confirm Check Out'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Guest Info Modal */}
      {viewingGuestId !== null && guestInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close guest info"
            onClick={closeGuestInfo}
            className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="guest-info-title"
            className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6 max-h-[80vh] overflow-y-auto"
          >
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3 id="guest-info-title" className="font-semibold text-card-foreground">
                  Guest Information
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Details for {guestInfo.firstName} {guestInfo.lastName}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close guest info"
                onClick={closeGuestInfo}
                className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">ID</label>
                  <p className="font-mono text-sm text-foreground">#{guestInfo.id}</p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Name</label>
                  <p className="font-medium text-foreground">{guestInfo.firstName} {guestInfo.lastName}</p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Email</label>
                  <p className="text-sm text-foreground flex items-center gap-1">
                    {guestInfo.email ? (
                      <>
                        <Mail className="w-3 h-3 text-muted-foreground" />
                        {guestInfo.email}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Phone</label>
                  <p className="text-sm text-foreground flex items-center gap-1">
                    <Phone className="w-3 h-3 text-muted-foreground" />
                    {guestInfo.phone}
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">ID Number</label>
                  <p className="font-mono text-sm text-foreground">{guestInfo.idNumber}</p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Emergency Contact</label>
                  <p className="text-sm text-foreground flex items-center gap-1">
                    {guestInfo.emergencyContact ? (
                      <>
                        <User className="w-3 h-3 text-muted-foreground" />
                        {guestInfo.emergencyContact}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <button
                type="button"
                onClick={closeGuestInfo}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Payment Info Modal */}
      {viewingPaymentReservationId !== null && paymentInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close payment info"
            onClick={closePaymentInfo}
            className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-info-title"
            className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6 max-h-[80vh] overflow-y-auto"
          >
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3 id="payment-info-title" className="font-semibold text-card-foreground">
                  Payment Information
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Invoice #{paymentInfo.id} for reservation #{paymentInfo.reservationId}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close payment info"
                onClick={closePaymentInfo}
                className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Invoice ID</label>
                  <p className="font-mono text-sm text-foreground">#{paymentInfo.id}</p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Reservation ID</label>
                  <p className="font-mono text-sm text-foreground">#{paymentInfo.reservationId}</p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Guest</label>
                  <p className="font-medium text-foreground">{paymentInfo.guestName}</p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Room</label>
                  <p className="text-sm text-foreground">
                    {paymentInfo.roomNumber} · {paymentInfo.roomTypeName}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-background p-4 space-y-3">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Room Charges</span>
                  <span className="tabular-nums text-foreground">${Number(paymentInfo.roomCharges).toFixed(2)}</span>
                </div>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Service Charges</span>
                  <span className="tabular-nums text-foreground">${Number(paymentInfo.serviceCharges).toFixed(2)}</span>
                </div>
                <div className="flex justify-between gap-3 text-sm font-semibold border-t border-border pt-3">
                  <span className="text-foreground">Total Amount</span>
                  <span className="tabular-nums text-foreground">${Number(paymentInfo.totalAmount).toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Paid Amount (Ledger)</label>
                  <p className="font-medium text-emerald-600 dark:text-emerald-300">
                    ${Number(paymentInfo.paidAmount).toFixed(2)}
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Balance Due</label>
                  <p className="font-medium text-rose-600 dark:text-rose-300">
                    ${(Number(paymentInfo.totalAmount) - Number(paymentInfo.paidAmount)).toFixed(2)}
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Payment Method</label>
                  <p className="text-sm text-foreground flex items-center gap-1">
                    {paymentInfo.paymentMethod ? (
                      <>
                        <CreditCard className="w-3 h-3 text-muted-foreground" />
                        {paymentInfo.paymentMethod}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">Invoice Ledger Status</label>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      paymentInfo.paymentStatus === 'COMPLETED'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                        : paymentInfo.paymentStatus === 'PARTIAL'
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                          : 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30'
                    }`}
                  >
                    {paymentInfo.paymentStatus}
                  </span>
                </div>
                <p className="col-span-2 text-xs text-muted-foreground">
                  Invoice payment figures reflect application records only and are not provider confirmation.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <button
                type="button"
                onClick={closePaymentInfo}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}