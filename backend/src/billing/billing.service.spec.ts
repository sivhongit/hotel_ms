import { BadRequestException, ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BillingService } from './billing.service.js';

describe('BillingService payment transactions', () => {
  let service: BillingService;
  const mockManager = {
    query: vi.fn(),
  };
  const mockDataSource = {
    query: vi.fn(),
    transaction: vi.fn(async (callback: (manager: typeof mockManager) => Promise<unknown>) =>
      callback(mockManager),
    ),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [BillingService, { provide: DataSource, useValue: mockDataSource }],
    }).compile();
    service = moduleRef.get(BillingService);
  });

  it('creates a pending simulated transaction without marking the invoice paid', async () => {
    const transaction = {
      id: 12,
      invoiceId: 3,
      transactionType: 'PAYMENT',
      amount: '25.00',
      paymentMethod: 'ABA_PAY',
      status: 'PENDING',
      mode: 'SIMULATED',
    };
    mockManager.query
      .mockResolvedValueOnce([{ id: 3, total_amount: '100.00', paid_amount: '20.00' }])
      .mockResolvedValueOnce([{ total: '0.00' }])
      .mockResolvedValueOnce([transaction]);

    await expect(
      service.recordPayment(3, { amount: 25, paymentMethod: 'ABA_PAY' }),
    ).resolves.toEqual(transaction);
    expect(mockManager.query).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining("'PENDING', 'SIMULATED'"),
      [3, '25.00', 'ABA_PAY'],
    );
    expect(mockManager.query).not.toHaveBeenCalledWith(
      expect.stringContaining('UPDATE invoices'),
      expect.anything(),
    );
  });

  it('updates the invoice only after an explicit simulated paid result', async () => {
    const payment = {
      id: 12,
      invoiceId: 3,
      transactionType: 'PAYMENT',
      amount: '25.00',
      paymentMethod: 'ABA_PAY',
      status: 'PENDING',
      mode: 'SIMULATED',
    };
    mockManager.query
      .mockResolvedValueOnce([payment])
      .mockResolvedValueOnce([{ id: 3, total_amount: '100.00', paid_amount: '20.00' }])
      .mockResolvedValueOnce([{ total: '0.00' }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ ...payment, status: 'PAID' }]);

    await expect(service.simulatePaymentResult(3, 12, 'PAID')).resolves.toMatchObject({
      status: 'PAID',
    });
    expect(mockManager.query).toHaveBeenNthCalledWith(
      4,
      expect.stringContaining('UPDATE invoices'),
      ['45.00', 'PARTIAL', 'ABA_PAY', 3],
    );
  });

  it('records a refund and reduces the invoice paid balance', async () => {
    mockManager.query
      .mockResolvedValueOnce([{
        id: 12,
        invoiceId: 3,
        transactionType: 'PAYMENT',
        amount: '50.00',
        paymentMethod: 'CASH',
        status: 'PAID',
        mode: 'SIMULATED',
      }])
      .mockResolvedValueOnce([{ total: '10.00' }])
      .mockResolvedValueOnce([{ id: 3, total_amount: '100.00', paid_amount: '70.00' }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{
        id: 20,
        invoiceId: 3,
        originalTransactionId: 12,
        transactionType: 'REFUND',
        amount: '15.00',
        paymentMethod: 'CASH',
        status: 'REFUNDED',
        mode: 'SIMULATED',
      }]);

    await expect(service.refundPayment(3, 12, 15)).resolves.toMatchObject({
      transactionType: 'REFUND',
      status: 'REFUNDED',
    });
    expect(mockManager.query).toHaveBeenNthCalledWith(
      4,
      expect.stringContaining('UPDATE invoices'),
      ['55.00', 'PARTIAL', 3],
    );
  });

  it('rejects invalid methods and disables simulated payments in production', async () => {
    await expect(service.recordPayment(3, null)).rejects.toThrow(BadRequestException);
    await expect(
      service.recordPayment(3, { amount: 10, paymentMethod: 'UNSUPPORTED' }),
    ).rejects.toThrow(BadRequestException);
    expect(mockDataSource.transaction).not.toHaveBeenCalled();

    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await expect(
        service.recordPayment(3, { amount: 10, paymentMethod: 'CASH' }),
      ).rejects.toThrow(ServiceUnavailableException);
      await expect(service.refundPayment(3, 12, 5)).rejects.toThrow(ServiceUnavailableException);
    } finally {
      if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalNodeEnv;
    }

    expect(mockDataSource.transaction).not.toHaveBeenCalled();
  });

  it('rejects resolving a payment that is no longer pending', async () => {
    mockManager.query.mockResolvedValueOnce([{
      id: 12,
      invoiceId: 3,
      transactionType: 'PAYMENT',
      amount: '25.00',
      status: 'FAILED',
      mode: 'SIMULATED',
    }]);

    await expect(service.simulatePaymentResult(3, 12, 'PAID')).rejects.toThrow(ConflictException);
    expect(mockManager.query).toHaveBeenCalledTimes(1);
  });
});
