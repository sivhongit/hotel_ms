import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Printer, ReceiptText, RotateCcw, X } from 'lucide-react';
import api from '../services/api';
import type {
  InvoiceItem,
  PaymentMethod,
  PaymentStatus,
  PaymentTransactionItem,
  PaymentTransactionStatus,
} from '../types/hostel';

const paymentMethods: Array<{ value: PaymentMethod; label: string }> = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CREDIT_DEBIT_CARD', label: 'Credit/Debit Card' },
  { value: 'ABA_PAY', label: 'ABA Pay' },
  { value: 'VISA_MASTERCARD', label: 'Visa/Mastercard' },
];

function getSelectedInvoiceId(
  invoices: InvoiceItem[],
  currentId: string,
  reservationId: string | null,
) {
  const reservationInvoice = reservationId
    ? invoices.find((invoice) => String(invoice.reservationId) === reservationId)
    : undefined;
  if (reservationInvoice) return String(reservationInvoice.id);
  if (invoices.some((invoice) => String(invoice.id) === currentId)) return currentId;
  return invoices[0] ? String(invoices[0].id) : '';
}

function formatCurrency(value: string | number) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(value));
}

function formatPaymentMethod(method: string) {
  return paymentMethods.find((item) => item.value === method)?.label ?? method.replaceAll('_', ' ');
}

function getInvoiceStatusLabel(status: PaymentStatus) {
  if (status === 'COMPLETED') return 'Paid in ledger';
  if (status === 'PARTIAL') return 'Partially paid';
  return 'Pending';
}

export default function BillingPage() {
  const [searchParams] = useSearchParams();
  const reservationIdFromUrl = searchParams.get('reservationId');
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [transactions, setTransactions] = useState<PaymentTransactionItem[]>([]);
  const [transactionsVersion, setTransactionsVersion] = useState(0);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTransactionId, setActiveTransactionId] = useState<number | null>(null);
  const [refundTransaction, setRefundTransaction] = useState<PaymentTransactionItem | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [invoicePreviewId, setInvoicePreviewId] = useState<number | null>(null);

  const selectedInvoice = invoices.find((invoice) => String(invoice.id) === selectedId);
  const previewInvoice = invoices.find((invoice) => invoice.id === invoicePreviewId);
  const paymentAvailableBalance = selectedInvoice
    ? Math.max(
        0,
        Number(selectedInvoice.outstandingAmount) - Number(selectedInvoice.pendingAmount),
      )
    : 0;

  const loadInvoices = async () => {
    const { data } = await api.get<InvoiceItem[]>('/invoices');
    setInvoices(data);
    setSelectedId((current) => getSelectedInvoiceId(data, current, reservationIdFromUrl));
  };

  useEffect(() => {
    let active = true;

    api
      .get<InvoiceItem[]>('/invoices')
      .then(({ data }) => {
        if (!active) return;
        setInvoices(data);
        setSelectedId((current) => getSelectedInvoiceId(data, current, reservationIdFromUrl));
        setTransactionsLoading(data.length > 0);
      })
      .catch(() => {
        if (active) setError('Failed to load invoices.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reservationIdFromUrl]);

  useEffect(() => {
    if (!selectedId) return;

    let active = true;
    api
      .get<PaymentTransactionItem[]>(`/invoices/${selectedId}/transactions`)
      .then(({ data }) => {
        if (active) {
          setTransactions(data);
          setTransactionsError('');
        }
      })
      .catch(() => {
        if (active) setTransactionsError('Failed to load payment history.');
      })
      .finally(() => {
        if (active) setTransactionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId, transactionsVersion]);

  useEffect(() => {
    if (!previewInvoice) return;
    document.body.classList.add('printing-invoice');
    return () => document.body.classList.remove('printing-invoice');
  }, [previewInvoice]);

  const refreshAfterTransaction = async () => {
    setTransactionsLoading(true);
    setTransactionsVersion((version) => version + 1);
    try {
      await loadInvoices();
    } catch {
      setError('Transaction updated, but invoice balances could not be refreshed. Reload the page to verify the balance.');
    }
  };

  const handleRecordPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedInvoice) return;

    setMessage('');
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post<Pick<PaymentTransactionItem, 'id'>>(
        `/invoices/${selectedInvoice.id}/payments`,
        { amount: Number(amount), paymentMethod },
      );
      setAmount('');
      setMessage(
        `Simulated transaction #${data.id} created as PENDING. It has not been applied to the invoice balance.`,
      );
      await refreshAfterTransaction();
    } catch (err: unknown) {
      const responseMessage = (
        err as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      setError(
        Array.isArray(responseMessage)
          ? responseMessage.join(', ')
          : responseMessage || 'Could not create the payment transaction.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateResult = async (
    transaction: PaymentTransactionItem,
    status: Extract<PaymentTransactionStatus, 'PAID' | 'FAILED'>,
  ) => {
    setMessage('');
    setError('');
    setActiveTransactionId(transaction.id);
    try {
      await api.patch(
        `/invoices/${transaction.invoiceId}/payments/${transaction.id}/simulate`,
        { status },
      );
      setMessage(
        status === 'PAID'
          ? `Simulated payment #${transaction.id} marked Paid. No real payment was processed.`
          : `Simulated payment #${transaction.id} marked Failed; the invoice balance is unchanged.`,
      );
      await refreshAfterTransaction();
    } catch (err: unknown) {
      const responseMessage = (
        err as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      setError(
        Array.isArray(responseMessage)
          ? responseMessage.join(', ')
          : responseMessage || 'Could not update the simulated payment.',
      );
    } finally {
      setActiveTransactionId(null);
    }
  };

  const handleRefund = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!refundTransaction) return;

    setMessage('');
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post<Pick<PaymentTransactionItem, 'id'>>(
        `/invoices/${refundTransaction.invoiceId}/payments/${refundTransaction.id}/refund`,
        { amount: Number(refundAmount) },
      );
      setRefundTransaction(null);
      setRefundAmount('');
      setMessage(
        `Simulated refund #${data.id} recorded. No real refund was processed.`,
      );
      await refreshAfterTransaction();
    } catch (err: unknown) {
      const responseMessage = (
        err as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      setError(
        Array.isArray(responseMessage)
          ? responseMessage.join(', ')
          : responseMessage || 'Could not process the simulated refund.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const invoiceStatusStyles: Record<PaymentStatus, string> = {
    PENDING: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
    PARTIAL: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
    COMPLETED: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  };
  const transactionStatusStyles: Record<PaymentTransactionStatus, string> = {
    PENDING: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
    PAID: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    FAILED: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
    REFUNDED: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
  };

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold text-foreground">Payment Management</h2>
        <p className="text-sm text-muted-foreground">
          Record simulated payments, review transaction history, and track invoice balances.
        </p>
      </header>

      <div
        role="note"
        className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300"
      >
        Development simulation only. No payment provider is connected; simulated payments and refunds do not transfer real money. Historical invoice balances are labeled Legacy · unverified in transaction history.
      </div>

      {message && (
        <div role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-600 dark:text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleRecordPayment}
        className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-5 shadow-sm sm:grid-cols-4 sm:items-end"
      >
        <div>
          <label htmlFor="payment-invoice" className="mb-1 block text-xs text-muted-foreground">
            Invoice
          </label>
          <select
            id="payment-invoice"
            value={selectedId}
            onChange={(event) => {
              setTransactionsLoading(true);
              setTransactionsError('');
              setSelectedId(event.target.value);
            }}
            required
            disabled={loading || invoices.length === 0}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground disabled:opacity-60"
          >
            {invoices.map((invoice) => (
              <option key={invoice.id} value={invoice.id}>
                #{invoice.id} · {invoice.guestName} · Balance {formatCurrency(invoice.outstandingAmount)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="payment-amount" className="mb-1 block text-xs text-muted-foreground">
            Amount ($)
          </label>
          <input
            id="payment-amount"
            type="number"
            step="0.01"
            min="0.01"
            max={paymentAvailableBalance.toFixed(2)}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
        </div>

        <div>
          <label htmlFor="payment-method" className="mb-1 block text-xs text-muted-foreground">
            Payment method
          </label>
          <select
            id="payment-method"
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          >
            {paymentMethods.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting || loading || !selectedInvoice || paymentAvailableBalance <= 0}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
        >
          {submitting ? 'Creating…' : 'Create simulated payment'}
        </button>
        <p className="text-xs text-muted-foreground sm:col-span-4">
          New transactions start Pending. Use the transaction history below to explicitly simulate a Paid or Failed result.
        </p>
      </form>

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="border-b border-border p-5">
          <h3 className="font-medium text-card-foreground">Invoices & Outstanding Balances</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Invoice totals are generated with each reservation. Use Generate invoice to print a copy.
          </p>
        </div>
        {loading ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Loading invoices…</p>
        ) : invoices.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No invoices found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Guest / Room</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Outstanding</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className={`cursor-pointer hover:bg-accent/50 ${selectedId === String(invoice.id) ? 'bg-accent/30' : ''}`}
                    onClick={() => {
                      if (selectedId === String(invoice.id)) return;
                      setTransactionsLoading(true);
                      setTransactionsError('');
                      setSelectedId(String(invoice.id));
                    }}
                  >
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{invoice.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{invoice.guestName}</p>
                      <p className="text-xs text-muted-foreground">
                        Reservation #{invoice.reservationId} · Room {invoice.roomNumber} · {invoice.roomTypeName}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">
                      {formatCurrency(invoice.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-600 dark:text-emerald-300">
                      {formatCurrency(invoice.paidAmount)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium text-foreground">
                      {formatCurrency(invoice.outstandingAmount)}
                      {Number(invoice.pendingAmount) > 0 && (
                        <p className="text-xs font-normal text-amber-600 dark:text-amber-300">
                          {formatCurrency(invoice.pendingAmount)} pending
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs ${invoiceStatusStyles[invoice.paymentStatus]}`}>
                        {getInvoiceStatusLabel(invoice.paymentStatus)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setInvoicePreviewId(invoice.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <ReceiptText size={14} aria-hidden="true" />
                        Generate invoice
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
          <div>
            <h3 className="font-medium text-card-foreground">Payment History</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {selectedInvoice
                ? `Transactions for invoice #${selectedInvoice.id}`
                : 'Select an invoice to view its transactions.'}
            </p>
          </div>
          {selectedInvoice && (
            <div className="text-right text-sm">
              <span className="text-muted-foreground">Outstanding </span>
              <span className="font-semibold tabular-nums text-card-foreground">
                {formatCurrency(selectedInvoice.outstandingAmount)}
              </span>
            </div>
          )}
        </div>
        {transactionsError ? (
          <p role="alert" className="p-6 text-center text-sm text-destructive">{transactionsError}</p>
        ) : transactionsLoading ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Loading transaction history…</p>
        ) : transactions.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No transactions recorded for this invoice.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type / Method</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {new Date(transaction.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">
                        {transaction.transactionType === 'REFUND' ? 'Refund' : 'Payment'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatPaymentMethod(transaction.paymentMethod)}
                        {transaction.originalTransactionId && ` · Payment #${transaction.originalTransactionId}`}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                      {transaction.transactionType === 'REFUND' ? '−' : ''}
                      {formatCurrency(transaction.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs ${transactionStatusStyles[transaction.status]}`}>
                        {transaction.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {transaction.mode === 'SIMULATED' ? 'Simulated · no real transfer' : 'Legacy · unverified'}
                      {transaction.note && (
                        <p className="mt-1 max-w-xs whitespace-normal">{transaction.note}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {transaction.status === 'PENDING' && transaction.mode === 'SIMULATED' && (
                          <>
                            <button
                              type="button"
                              disabled={activeTransactionId !== null}
                              onClick={() => void handleSimulateResult(transaction, 'PAID')}
                              className="text-xs font-medium text-emerald-600 hover:underline disabled:opacity-50 dark:text-emerald-300"
                            >
                              Simulate Paid
                            </button>
                            <button
                              type="button"
                              disabled={activeTransactionId !== null}
                              onClick={() => void handleSimulateResult(transaction, 'FAILED')}
                              className="text-xs font-medium text-destructive hover:underline disabled:opacity-50"
                            >
                              Simulate Failed
                            </button>
                          </>
                        )}
                        {transaction.transactionType === 'PAYMENT' &&
                          transaction.status === 'PAID' &&
                          transaction.mode === 'SIMULATED' &&
                          Number(transaction.refundableAmount) > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setRefundTransaction(transaction);
                                setRefundAmount(transaction.refundableAmount);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                              <RotateCcw size={13} aria-hidden="true" />
                              Refund
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {refundTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close refund dialog"
            onClick={() => setRefundTransaction(null)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <section role="dialog" aria-modal="true" aria-labelledby="refund-title" className="relative z-10 w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 id="refund-title" className="font-semibold text-card-foreground">Simulate Refund</h3>
              <button type="button" aria-label="Close refund dialog" onClick={() => setRefundTransaction(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              Development simulation only. This will update the invoice balance but will not move real money.
            </p>
            <form onSubmit={handleRefund} className="space-y-4">
              <label className="block text-xs text-muted-foreground">
                Refund amount (up to {formatCurrency(refundTransaction.refundableAmount)})
                <input
                  type="number"
                  min="0.01"
                  max={refundTransaction.refundableAmount}
                  step="0.01"
                  required
                  value={refundAmount}
                  onChange={(event) => setRefundAmount(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRefundTransaction(null)} className="rounded-lg border border-border px-3 py-2 text-sm text-foreground">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">
                  {submitting ? 'Processing…' : 'Confirm simulated refund'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {previewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
          <button
            type="button"
            aria-label="Close invoice"
            onClick={() => setInvoicePreviewId(null)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm print-hidden"
          />
          <section
            data-print-invoice
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoice-title"
            className="relative z-10 w-full max-w-xl rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xl"
          >
            <div className="mb-6 flex items-start justify-between gap-3 border-b border-border pb-4 print-hidden">
              <div>
                <h3 id="invoice-title" className="font-semibold">Invoice #{previewInvoice.id}</h3>
                <p className="mt-1 text-xs text-muted-foreground">Printable invoice copy</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
                >
                  <Printer size={15} aria-hidden="true" />
                  Print
                </button>
                <button type="button" aria-label="Close invoice" onClick={() => setInvoicePreviewId(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="space-y-5">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Hostel invoice</p>
                <h2 className="mt-1 text-2xl font-semibold">Invoice #{previewInvoice.id}</h2>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <dt className="text-muted-foreground">Guest</dt>
                <dd className="text-right font-medium">{previewInvoice.guestName}</dd>
                <dt className="text-muted-foreground">Reservation</dt>
                <dd className="text-right font-medium">#{previewInvoice.reservationId}</dd>
                <dt className="text-muted-foreground">Room</dt>
                <dd className="text-right font-medium">
                  {previewInvoice.roomNumber} · {previewInvoice.roomTypeName}
                </dd>
              </dl>
              <dl className="space-y-2 border-y border-border py-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Room charges</dt>
                  <dd>{formatCurrency(previewInvoice.roomCharges)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Service charges</dt>
                  <dd>{formatCurrency(previewInvoice.serviceCharges)}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-border pt-3 font-semibold">
                  <dt>Total</dt>
                  <dd>{formatCurrency(previewInvoice.totalAmount)}</dd>
                </div>
                <div className="flex justify-between gap-4 text-emerald-600 dark:text-emerald-300">
                  <dt>Paid</dt>
                  <dd>{formatCurrency(previewInvoice.paidAmount)}</dd>
                </div>
                <div className="flex justify-between gap-4 font-semibold">
                  <dt>Outstanding balance</dt>
                  <dd>{formatCurrency(previewInvoice.outstandingAmount)}</dd>
                </div>
              </dl>
              <p className="text-xs text-muted-foreground">
                Payment status: {getInvoiceStatusLabel(previewInvoice.paymentStatus)}
              </p>
              <p className="hidden text-xs text-muted-foreground print:block">
                Development simulation records are not proof of a real payment.
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
