import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService room creation', () => {
  let service: DashboardService;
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
    mockManager.query.mockReset();
    const moduleRef = await Test.createTestingModule({
      providers: [DashboardService, { provide: DataSource, useValue: mockDataSource }],
    }).compile();

    service = moduleRef.get(DashboardService);
  });

  it('counts partial invoice payments in total collected', async () => {
    mockDataSource.query.mockResolvedValue([]);

    await service.getStats();

    const totalCollectedQuery = mockDataSource.query.mock.calls[2][0];
    expect(totalCollectedQuery).toContain('SUM(paid_amount)');
    expect(totalCollectedQuery).not.toContain("payment_status = 'COMPLETED'");
  });

  it('groups revenue by invoice updated_at', async () => {
    const result = [{
      period: 'Nov 2026',
      totalInvoiced: '100.00',
      totalPaid: '50.00',
      outstanding: '50.00',
    }];
    mockDataSource.query.mockResolvedValueOnce(result);

    await expect(service.getMonthlyRevenue()).resolves.toEqual(result);
    expect(mockDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining("date_trunc('month', i.updated_at)"),
    );
    expect(mockDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining("FROM invoices i"),
    );
  });

  it('preserves camel-case reservation status keys in query results', async () => {
    mockDataSource.query.mockResolvedValueOnce([]);

    await expect(service.getReservationTrends()).resolves.toEqual([]);
    expect(mockDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining('AS "checkedIn"'),
    );
    expect(mockDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining('AS "checkedOut"'),
    );
  });

  it('creates an available room with a normalized room number', async () => {
    const room = {
      id: 2,
      roomNumber: '102',
      status: 'AVAILABLE',
      roomTypeName: 'Double/Twin',
      bedCount: 2,
      pricePerNight: '24.00',
      floor: null,
    };
    mockDataSource.query
      .mockResolvedValueOnce([{ id: 2 }])
      .mockResolvedValueOnce([room]);

    await expect(service.createRoom({ roomNumber: ' 102 ', roomTypeId: 2 })).resolves.toEqual(room);
    expect(mockDataSource.query).toHaveBeenNthCalledWith(2, expect.any(String), ['102', 2, null]);
  });

  it('rejects unknown room types and duplicate room numbers', async () => {
    mockDataSource.query.mockResolvedValueOnce([]);
    await expect(service.createRoom({ roomNumber: '102', roomTypeId: 999 })).rejects.toThrow(
      NotFoundException,
    );

    mockDataSource.query
      .mockResolvedValueOnce([{ id: 2 }])
      .mockResolvedValueOnce([]);
    await expect(service.createRoom({ roomNumber: '102', roomTypeId: 2 })).rejects.toThrow(
      ConflictException,
    );
  });

  it('rejects an empty room number without querying the database', async () => {
    await expect(service.createRoom({ roomNumber: '  ', roomTypeId: 2 })).rejects.toThrow(
      BadRequestException,
    );
    expect(mockDataSource.query).not.toHaveBeenCalled();
  });

  it('creates room types for the supported bed counts with a custom nightly rate', async () => {
    mockDataSource.query
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{
        id: 8,
        name: 'Family Six',
        bedCount: 6,
        maxOccupancy: 6,
        pricePerNight: '125.00',
        bedConfiguration: 'BUNK',
      }]);

    await expect(service.createRoomType({
      name: ' Family Six ',
      bedCount: 6,
      pricePerNight: 125,
    })).resolves.toMatchObject({ id: 8, bedCount: 6, pricePerNight: '125.00' });
    expect(mockDataSource.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('INSERT INTO room_types'),
      ['Family Six', 6, '125.00', 'BUNK'],
    );
  });

  it('rejects unsupported bed counts before querying', async () => {
    await expect(service.createRoomType({
      name: 'Triple',
      bedCount: 3,
      pricePerNight: 75,
    })).rejects.toThrow(BadRequestException);
    expect(mockDataSource.query).not.toHaveBeenCalled();
  });

  it('accepts only the supported housekeeping states', async () => {
    await expect(service.setHousekeepingStatus(4, 'BROKEN')).rejects.toThrow(BadRequestException);
    expect(mockDataSource.query).not.toHaveBeenCalled();

    mockManager.query
      .mockResolvedValueOnce([{ id: 4, roomNumber: '204', housekeepingStatus: 'DIRTY' }])
      .mockResolvedValueOnce([{ id: 4, roomNumber: '204', housekeepingStatus: 'BEING_CLEANED' }])
      .mockResolvedValueOnce([]);
    await expect(service.setHousekeepingStatus(4, 'BEING_CLEANED')).resolves.toEqual({
      id: 4,
      roomNumber: '204',
      housekeepingStatus: 'BEING_CLEANED',
    });
    expect(mockManager.query).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('INSERT INTO staff_notifications'),
      [
        'HOUSEKEEPING',
        'Housekeeping status changed',
        'Room 204 is now being cleaned.',
        'ROOM',
        4,
        expect.stringMatching(/^event:housekeeping:4:BEING_CLEANED:/),
        ['ADMIN', 'HOUSEKEEPING'],
      ],
    );
  });
});
