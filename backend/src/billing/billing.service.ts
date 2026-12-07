import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

const PAYMENT_METHODS = ['CASH', 'CREDIT_DEBIT_CARD'];

@Injectable()
export class BillingService {
  constructor(private dataSource: DataSource) {}

  async findAll() {
    return this.dataSource.query(`
      SELECT
        i.id,
        i.reservation_id AS "reservationId",
        i.room_charges AS "roomCharges",
        i.service_charges AS "serviceCharges",
        i.total_amount AS "totalAmount",
        i.paid_amount AS "paidAmount",
        (i.total_amount - i.paid_amount)::text AS "outstandingAmount",
        COALESCE((
          SELECT SUM(t.amount)
          FROM payment_transactions t
          WHERE t.invoice_id = i.id
            AND t.transaction_type = 'PAYMENT'
            AND t.status = 'PENDING'
        ), 0)::text AS "pendingAmount",
        i.payment_method AS "paymentMethod",
        i.payment_status AS "paymentStatus",
        CONCAT(g.first_name, ' ', g.last_name) AS "guestName",
        r.room_number AS "roomNumber",
        rt.name AS "roomTypeName"
      FROM invoices i
      JOIN reservations res ON res.id = i.reservation_id
      JOIN guests g ON g.id = res.guest_id
      JOIN rooms r ON r.id = res.room_id
      JOIN room_types rt ON rt.id = r.room_type_id
      ORDER BY i.id DESC
    `);
  }

  async findTransactions(invoiceId: number) {
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      throw new BadRequestException('A valid invoice ID is required');
    }

    return this.dataSource.query(
      `SELECT
         t.id,
         t.invoice_id AS "invoiceId",
         t.original_transaction_id AS "originalTransactionId",
         t.transaction_type AS "transactionType",
         t.amount::text AS amount,
         t.payment_method AS "paymentMethod",
         t.status,
         t.mode,
         t.note,
         t.created_at AS "createdAt"
       FROM payment_transactions t
       WHERE t.invoice_id = $1
       ORDER BY t.created_at DESC, t.id DESC`,
      [invoiceId],
    );
  }

  async recordPayment(
    invoiceId: number,
    dto: { amount: number; paymentMethod: string } | null,
  ) {
    if (!dto) throw new BadRequestException('Payment details are required');
    const amountCents = this.toCents(dto.amount);
    if (!PAYMENT_METHODS.includes(dto.paymentMethod)) {
      throw new BadRequestException('Choose a valid payment method');
    }

    return this.dataSource.transaction(async (manager) => {
      const [invoice] = await manager.query(
        `SELECT id, total_amount, paid_amount, payment_status
         FROM invoices WHERE id = $1 FOR UPDATE`,
        [invoiceId],
      );

      if (!invoice) {
        throw new NotFoundException('Invoice not found');
      }

      const [pending] = await manager.query(
        `SELECT COALESCE(SUM(amount), 0)::text AS total
         FROM payment_transactions
         WHERE invoice_id = $1
           AND transaction_type = 'PAYMENT'
           AND status = 'PENDING'`,
        [invoiceId],
      );
      const totalCents = this.toStoredCents(invoice.total_amount);
      const paidCents = this.toStoredCents(invoice.paid_amount);
      const pendingCents = this.toStoredCents(pending.total);
      const remainingCents = totalCents - paidCents - pendingCents;
      if (amountCents > remainingCents) {
        throw new BadRequestException(
          `Payment amount exceeds the available balance. Remaining: ${(Math.max(remainingCents, 0) / 100).toFixed(2)}`,
        );
      }

      const newPaidCents = paidCents + amountCents;
      const paymentStatus = newPaidCents >= totalCents ? 'COMPLETED' : 'PARTIAL';
      await manager.query(
        `UPDATE invoices
         SET paid_amount = $1, payment_status = $2, payment_method = $3
         WHERE id = $4`,
        [(newPaidCents / 100).toFixed(2), paymentStatus, dto.paymentMethod, invoiceId],
      );

      const [transaction] = await manager.query(
        `INSERT INTO payment_transactions (
           invoice_id, transaction_type, amount, payment_method, status, mode
         )
         VALUES ($1, 'PAYMENT', $2, $3, 'PAID', 'MANUAL')
         RETURNING
           id,
           invoice_id AS "invoiceId",
           original_transaction_id AS "originalTransactionId",
           transaction_type AS "transactionType",
           amount::text AS amount,
           payment_method AS "paymentMethod",
           status,
           mode,
           note,
           created_at AS "createdAt"`,
        [invoiceId, (amountCents / 100).toFixed(2), dto.paymentMethod],
      );

      return transaction;
    });
  }

  private toCents(amount: number) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }
    const cents = Math.round(amount * 100);
    if (Math.abs(amount * 100 - cents) > 0.000001) {
      throw new BadRequestException('Amount can have at most two decimal places');
    }
    return cents;
  }

  private toStoredCents(amount: string | number) {
    const value = Number(amount);
    if (!Number.isFinite(value)) {
      throw new BadRequestException('Stored payment amount is invalid');
    }
    return Math.round(value * 100);
  }

}