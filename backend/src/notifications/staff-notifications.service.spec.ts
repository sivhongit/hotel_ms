import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  notifyStaffRoles,
  StaffNotificationsService,
} from './staff-notifications.service.js';

describe('StaffNotificationsService', () => {
  let service: StaffNotificationsService;
  const mockDataSource = {
    query: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        StaffNotificationsService,
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();
    service = moduleRef.get(StaffNotificationsService);
  });

  it('creates deduplicated daily front-desk alerts and returns the unread count', async () => {
    const items = [{ id: 1, type: 'TODAYS_ARRIVAL', readAt: null }];
    mockDataSource.query
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(items)
      .mockResolvedValueOnce([{ count: 1 }]);

    await expect(service.listForUser(7, 'RECEPTIONIST')).resolves.toEqual({
      items,
      unreadCount: 1,
    });
    expect(mockDataSource.query).toHaveBeenCalledTimes(5);
    expect(mockDataSource.query.mock.calls[0][0]).toContain("'TODAYS_ARRIVAL'");
    expect(mockDataSource.query.mock.calls[1][0]).toContain("'TODAYS_DEPARTURE'");
    expect(mockDataSource.query.mock.calls[2][0]).toContain("'UNPAID_BALANCE'");
    expect(mockDataSource.query.mock.calls[2][0]).toContain('ON CONFLICT (dedupe_key) DO NOTHING');
  });

  it('limits housekeeping daily alerts to administrators and housekeeping staff', async () => {
    mockDataSource.query
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ count: 0 }]);

    await service.listForUser(9, 'HOUSEKEEPING');

    expect(mockDataSource.query).toHaveBeenCalledTimes(3);
    expect(mockDataSource.query.mock.calls[0][0]).toContain("'HOUSEKEEPING'");
  });

  it('rejects invalid staff user IDs before querying', async () => {
    await expect(service.listForUser(0, 'ADMIN')).rejects.toThrow(BadRequestException);
    expect(mockDataSource.query).not.toHaveBeenCalled();
  });

  it('targets individual users with event notifications for selected roles', async () => {
    const manager = { query: jest.fn().mockResolvedValue([]) };
    await notifyStaffRoles(manager, ['ADMIN', 'RECEPTIONIST'], {
      type: 'NEW_RESERVATION',
      title: 'New reservation',
      message: 'A new reservation was made.',
      entityType: 'RESERVATION',
      entityId: 31,
      dedupeKey: 'event:new-reservation:31',
    });

    expect(manager.query).toHaveBeenCalledWith(
      expect.stringContaining('ON CONFLICT (dedupe_key) DO NOTHING'),
      [
        'NEW_RESERVATION',
        'New reservation',
        'A new reservation was made.',
        'RESERVATION',
        31,
        'event:new-reservation:31',
        ['ADMIN', 'RECEPTIONIST'],
      ],
    );
  });
});
