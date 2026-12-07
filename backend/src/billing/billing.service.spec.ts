import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BillingService } from './billing.service.js';

describe('BillingService payment transactions', () => {
  let service: BillingService;
  const mockManager = {
    query: jest.fn(),
  };
  const mockDataSource = {
    query: jest.fn(),
    transaction: jest.fn(async (callback: (manager: typeof mockManager) => Promise<unknown>) =>
      callback(mockManager),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [BillingService, { provide: DataSource, useValue: mockDataSource }],
    }).compile();
    service = moduleRef.get(BillingService);
  });

  it('records a manual payment and updates the invoice in the same transaction', async () => {
    const transaction = {
      id: 12,
      invoiceId: 3,
      transactionType: 'PAYMENT',
      amount: '25.00',
      paymentMethod: 'CASH',
      status: 'PAID',
      mode: 'MANUAL',
    };
    mockManager.query
      .mockResolvedValueOnce([{ id: 3, total_amount: '100.00', paid_amount: '20.00' }])
      .mockResolvedValueOnce([{ total: '0.00' }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([transaction]);

    await expect(
      service.recordPayment(3, { amount: 25, paymentMethod: 'CASH' }),
    ).resolves.toEqual(transaction);
    expect(mockManager.query).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('UPDATE invoices'),
      ['45.00', 'PARTIAL', 'CASH', 3],
    );
    expect(mockManager.query).toHaveBeenNthCalledWith(
      4,
      expect.stringContaining("'PAID', 'MANUAL'"),
      [3, '25.00', 'CASH'],
    );
  });

  it('records a full card payment against the remaining invoice balance', async () => {
    mockManager.query
      .mockResolvedValueOnce([{ id: 3, total_amount: '100.00', paid_amount: '20.00' }])
      .mockResolvedValueOnce([{ total: '0.00' }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 14, mode: 'MANUAL', status: 'PAID' }]);

    await expect(service.recordPayment(3, { amount: 80, paymentMethod: 'CREDIT_DEBIT_CARD' }))
      .resolves.toMatchObject({ mode: 'MANUAL', status: 'PAID' });
    expect(mockManager.query).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('UPDATE invoices'),
      ['100.00', 'COMPLETED', 'CREDIT_DEBIT_CARD', 3],
    );
  });

  it('rejects missing payment details and unsupported methods', async () => {
    await expect(service.recordPayment(3, null)).rejects.toThrow(BadRequestException);
    await expect(
      service.recordPayment(3, { amount: 10, paymentMethod: 'UNSUPPORTED' }),
    ).rejects.toThrow(BadRequestException);
    expect(mockDataSource.transaction).not.toHaveBeenCalled();
  });
});
