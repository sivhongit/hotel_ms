import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import api from '../services/api';
import type { GuestItem, GuestHistory } from '../types/hostel';

export default function GuestsPage() {
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewingHistoryId, setViewingHistoryId] = useState<number | null>(null);
  const [guestHistory, setGuestHistory] = useState<GuestHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [deletingGuestId, setDeletingGuestId] = useState<number | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadGuests = async () => {
    try {
      const { data } = await api.get<GuestItem[]>('/guests');
      setGuests(data);
    } catch {
      setError('Failed to load guests.');
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get<GuestItem[]>('/guests');
        if (active) setGuests(data);
      } catch {
        if (active) setError('Failed to load guests.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setIdNumber('');
    setEmergencyContact('');
  };

  const handleStartEdit = (g: GuestItem) => {
    setEditingId(g.id);
    setFirstName(g.firstName);
    setLastName(g.lastName);
    setEmail(g.email || '');
    setPhone(g.phone);
    setIdNumber(g.idNumber);
    setEmergencyContact(g.emergencyContact || '');
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewHistory = async (id: number) => {
    setViewingHistoryId(id);
    setHistoryLoading(true);
    try {
      const { data } = await api.get<GuestHistory>(`/guests/${id}/history`);
      setGuestHistory(data);
    } catch {
      setError('Failed to load guest history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const closeHistory = () => {
    setViewingHistoryId(null);
    setGuestHistory(null);
  };

  const handleDelete = async (guest: GuestItem) => {
    const name = `${guest.firstName} ${guest.lastName}`;
    if (!window.confirm(`Delete ${name}? Guests with online accounts or reservation history cannot be deleted.`)) {
      return;
    }

    setMessage('');
    setError('');
    setDeletingGuestId(guest.id);
    try {
      await api.delete(`/guests/${guest.id}`);
      if (editingId === guest.id) resetForm();
      setMessage(`${name} was deleted.`);
      await loadGuests();
    } catch (err: unknown) {
      const responseMessage =
        (err as { response?: { data?: { message?: string | string[] } } })?.response?.data
          ?.message || 'Could not delete guest.';
      setError(
        Array.isArray(responseMessage) ? responseMessage.join(', ') : String(responseMessage),
      );
    } finally {
      setDeletingGuestId(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        firstName,
        lastName,
        email: email || undefined,
        phone,
        idNumber,
        emergencyContact: emergencyContact || undefined,
      };

      if (editingId !== null) {
        await api.put(`/guests/${editingId}`, payload);
        setMessage(`Guest #${editingId} updated successfully.`);
      } else {
        await api.post('/guests', payload);
        setMessage('Guest profile created.');
      }

      resetForm();
      await loadGuests();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string | string[] } } })?.response?.data
          ?.message || 'Could not save guest.';
      setError(Array.isArray(msg) ? msg.join(', ') : String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Guests</h2>
        <p className="text-sm text-muted-foreground">Register travelers, manage ID/contact details, and update profiles</p>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-600 dark:text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border bg-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end shadow-sm"
      >
        <div>
          <label className="block text-xs text-muted-foreground mb-1">First Name</label>
          <input
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Last Name</label>
          <input
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Passport / ID Number</label>
          <input
            type="text"
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value)}
            required
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Email (optional)</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Emergency Contact (optional)</label>
          <input
            type="text"
            value={emergencyContact}
            onChange={(e) => setEmergencyContact(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-3">
          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-border bg-background hover:bg-accent text-foreground font-medium px-4 py-2 text-sm transition cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-60 text-primary-foreground font-medium px-4 py-2 text-sm transition cursor-pointer"
          >
            {submitting ? 'Saving...' : editingId !== null ? 'Update Guest' : 'Add Guest'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">ID / Passport</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {guests.map((g) => (
              <tr key={g.id} className="hover:bg-accent/50">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{g.id}</td>
                <td className="px-4 py-3 font-medium text-foreground">
                  {g.firstName} {g.lastName}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{g.idNumber}</td>
                <td className="px-4 py-3 text-muted-foreground">{g.phone}</td>
                <td className="px-4 py-3 text-muted-foreground">{g.email || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleViewHistory(g.id)}
                    disabled={historyLoading && viewingHistoryId === g.id}
                    className="rounded-md bg-sky-500/15 border border-sky-500/30 px-2.5 py-1 text-xs text-sky-600 hover:bg-sky-500/25 cursor-pointer font-medium disabled:opacity-50 mr-2"
                  >
                    {historyLoading && viewingHistoryId === g.id ? 'Loading...' : 'History'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(g)}
                    disabled={deletingGuestId !== null}
                    className="rounded-md bg-primary/15 border border-primary/30 px-2.5 py-1 text-xs text-primary hover:bg-primary/25 cursor-pointer font-medium"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(g)}
                    disabled={deletingGuestId !== null}
                    className="rounded-md bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-500/25 cursor-pointer font-medium disabled:opacity-50 ml-2"
                  >
                    {deletingGuestId === g.id ? 'Deleting...' : 'Delete'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {viewingHistoryId !== null && guestHistory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={closeHistory}
        >
          <div
            className="w-full max-w-4xl max-h-[80vh] bg-card rounded-xl border border-border shadow-xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h3 className="text-lg font-semibold text-foreground">
                Guest History — #{viewingHistoryId}
              </h3>
              <button
                onClick={closeHistory}
                className="rounded-md p-1 hover:bg-accent text-muted-foreground"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              <div>
                <h4 className="text-sm font-medium text-foreground mb-3">Reservations</h4>
                {guestHistory.reservations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No reservations found.</p>
                ) : (
                  <div className="rounded-lg border border-border overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-muted/50 border-b border-border">
                        <tr className="text-xs uppercase text-muted-foreground">
                          <th className="px-3 py-2">ID</th>
                          <th className="px-3 py-2">Room</th>
                          <th className="px-3 py-2">Room Type</th>
                          <th className="px-3 py-2">Check-in</th>
                          <th className="px-3 py-2">Check-out</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2 text-right">Total</th>
                          <th className="px-3 py-2 text-right">Paid</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {guestHistory.reservations.map((b) => (
                          <tr key={b.id} className="hover:bg-accent/50">
                            <td className="px-3 py-2 font-mono text-xs text-muted-foreground">#{b.id}</td>
                            <td className="px-3 py-2 text-foreground">{b.roomNumber}</td>
                            <td className="px-3 py-2 text-muted-foreground">{b.roomTypeName}</td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {new Date(b.checkIn).toLocaleDateString()}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {new Date(b.checkOut).toLocaleDateString()}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                  b.status === 'CONFIRMED'
                                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                    : b.status === 'CHECKED_IN'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                    : b.status === 'CHECKED_OUT'
                                    ? 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-300'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right text-foreground">
                              {Number(b.totalAmount).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>
                            <td className="px-3 py-2 text-right text-foreground">
                              {Number(b.paidAmount).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-sm font-medium text-foreground mb-3">Payments</h4>
                {guestHistory.payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No payments found.</p>
                ) : (
                  <div className="rounded-lg border border-border overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-muted/50 border-b border-border">
                        <tr className="text-xs uppercase text-muted-foreground">
                          <th className="px-3 py-2">Invoice</th>
                          <th className="px-3 py-2">Booking</th>
                          <th className="px-3 py-2">Room</th>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Method</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2 text-right">Total</th>
                          <th className="px-3 py-2 text-right">Paid</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {guestHistory.payments.map((p) => (
                          <tr key={p.invoiceId} className="hover:bg-accent/50">
                            <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                              #{p.invoiceId}
                            </td>
                            <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                              #{p.reservationId}
                            </td>
                            <td className="px-3 py-2 text-foreground">{p.roomNumber}</td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {new Date(p.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {p.paymentMethod || '—'}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                  p.paymentStatus === 'COMPLETED'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                    : p.paymentStatus === 'PARTIAL'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                                }`}
                              >
                                {p.paymentStatus}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right text-foreground">
                              {Number(p.totalAmount).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>
                            <td className="px-3 py-2 text-right text-foreground">
                              {Number(p.paidAmount).toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}