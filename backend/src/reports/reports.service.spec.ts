import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ReportsService } from './reports.service.js';

describe('ReportsService', () => {
  let service: ReportsService;
  const mockDataSource = {
    query: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ReportsService, { provide: DataSource, useValue: mockDataSource }],
    }).compile();

    service = moduleRef.get(ReportsService);
  });

  it('returns period reservations, current room status, invoice totals, and reservation rows', async () => {
    const stats = [{ total: 3, pending: 0, confirmed: 1, checkedIn: 1, checkedOut: 1, canceled: 0 }];
    const rooms = [{ total: 4, available: 2, occupied: 1, maintenance: 1 }];
    const invoices = [
      {
        count: 2,
        totalAmount: '100.00',
        paidAmount: '60.00',
        outstandingAmount: '40.00',
        pending: 0,
        partial: 1,
        completed: 1,
      },
    ];
    const reservations = [{ id: 8, guestName: 'Example Guest', roomNumber: '101', status: 'CONFIRMED' }];
    mockDataSource.query
      .mockResolvedValueOnce(stats)
      .mockResolvedValueOnce(rooms)
      .mockResolvedValueOnce(invoices)
      .mockResolvedValueOnce(reservations);

    await expect(service.getOverview('2026-11-01', '2026-11-25')).resolves.toEqual({
      from: '2026-11-01',
      to: '2026-11-25',
      reservations: stats[0],
      rooms: rooms[0],
      invoices: invoices[0],
      recentReservations: reservations,
    });
    expect(mockDataSource.query).toHaveBeenCalledTimes(4);
    expect(mockDataSource.query).toHaveBeenCalledWith(expect.any(String), [
      '2026-11-01',
      '2026-11-25',
    ]);
  });

  it('returns all-time totals when no date range is provided', async () => {
    mockDataSource.query
      .mockResolvedValueOnce([{ total: 3, pending: 0, confirmed: 1, checkedIn: 1, checkedOut: 1, canceled: 0 }])
      .mockResolvedValueOnce([{ total: 4, available: 2, occupied: 1, maintenance: 1 }])
      .mockResolvedValueOnce([{ count: 2, totalAmount: '100.00', paidAmount: '60.00', outstandingAmount: '40.00', pending: 0, partial: 1, completed: 1 }])
      .mockResolvedValueOnce([]);

    await expect(service.getOverview()).resolves.toMatchObject({ from: null, to: null });

    const queries = mockDataSource.query.mock.calls.map(([query]) => query as string);
    expect(queries[0]).not.toContain('BETWEEN');
    expect(queries[2]).not.toContain('BETWEEN');
    expect(queries[3]).not.toContain('BETWEEN');
  });

  it('rejects invalid and reversed date ranges before querying', async () => {
    await expect(service.getOverview('2026-02-30', '2026-03-01')).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.getOverview('2026-11-25', '2026-11-01')).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.getOverview('2026-11-01')).rejects.toThrow(BadRequestException);
    expect(mockDataSource.query).not.toHaveBeenCalled();
  });

  it('groups revenue trends by the linked reservation creation date', async () => {
    const rows = [{
      period: '2026-11',
      totalAmount: '100.00',
      paidAmount: '60.00',
      outstandingAmount: '40.00',
      count: 1,
    }];
    mockDataSource.query.mockResolvedValueOnce(rows);

    await expect(service.getRevenueTrends('monthly')).resolves.toEqual(rows);
    expect(mockDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining("to_char(res.created_at, 'YYYY-MM')"),
    );
  });
});
