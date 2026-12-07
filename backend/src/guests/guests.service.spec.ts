import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { GuestsService } from './guests.service.js';

describe('GuestsService', () => {
  let service: GuestsService;
  const manager = { query: jest.fn() };
  const dataSource = {
    transaction: jest.fn(async (callback: (manager: typeof manager) => Promise<unknown>) =>
      callback(manager),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GuestsService, { provide: DataSource, useValue: dataSource }],
    }).compile();
    service = moduleRef.get(GuestsService);
  });

  it('deletes an unlinked guest without reservation history', async () => {
    manager.query
      .mockResolvedValueOnce([{ id: 1, userId: null }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    await expect(service.remove(1)).resolves.toEqual({ success: true });
    expect(manager.query).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('FOR UPDATE'),
      [1],
    );
    expect(manager.query).toHaveBeenNthCalledWith(
      3,
      'DELETE FROM guests WHERE id = $1',
      [1],
    );
  });

  it('preserves guests with reservation history', async () => {
    manager.query
      .mockResolvedValueOnce([{ id: 1, userId: null }])
      .mockResolvedValueOnce([{ id: 12 }]);

    await expect(service.remove(1)).rejects.toThrow(
      new ConflictException('Cannot delete a guest with reservation history'),
    );
    expect(manager.query).toHaveBeenCalledTimes(2);
  });

  it('preserves guests linked to online accounts', async () => {
    manager.query.mockResolvedValueOnce([{ id: 1, userId: 7 }]);

    await expect(service.remove(1)).rejects.toThrow(
      new ConflictException('Cannot delete a guest linked to an online account'),
    );
    expect(manager.query).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid and missing guest IDs', async () => {
    await expect(service.remove(0)).rejects.toThrow(BadRequestException);
    expect(dataSource.transaction).not.toHaveBeenCalled();

    manager.query.mockResolvedValueOnce([]);
    await expect(service.remove(99)).rejects.toThrow(NotFoundException);
  });
});
