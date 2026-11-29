import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { BookingsService } from './bookings.service.js';


describe('BookingsService', () => {
    let service: BookingsService;

    const mockManager = {
        query: vi.fn(),
    };

    const mockDataSource = {
        transaction: vi.fn(async (cb: (manager: typeof mockManager) => Promise<unknown>) =>
            cb(mockManager),
        ),
    };

    beforeEach(async () => {
        vi.clearAllMocks();
        const moduleRef = await Test.createTestingModule({
            providers: [
                BookingsService,
                { provide: DataSource, useValue: mockDataSource },
            ],
        }).compile();

        service = moduleRef.get(BookingsService);
    });

    it('rejects overlapping dates on the same locked room', async () => {
        mockManager.query
            .mockResolvedValueOnce([{ id: 1, status: 'AVAILABLE', pricePerNight: '12.00' }])
            .mockResolvedValueOnce([{ id: 99 }]);

        await expect(
            service.createBooking(
                { guestId: 1, roomId: 1, checkIn: '2026-12-01', checkOut: '2026-12-05' },
                1,
            ),
        ).rejects.toThrow(ConflictException);
    });

    it('creates an invoice using the room type nightly price', async () => {
        mockManager.query
            .mockResolvedValueOnce([{ id: 1, status: 'AVAILABLE', pricePerNight: '24.00' }])
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ id: 10 }])
            .mockResolvedValueOnce([]);

        await service.createBooking(
            { guestId: 1, roomId: 1, checkIn: '2026-12-01', checkOut: '2026-12-05' },
            1,
        );

        expect(mockManager.query).toHaveBeenNthCalledWith(
            4,
            expect.stringContaining('INSERT INTO invoices'),
            [10, '96.00'],
        );
    });

    it('marks the room occupied when checking in a confirmed booking', async () => {
        mockManager.query
            .mockResolvedValueOnce([{ id: 1, roomId: 7, status: 'CONFIRMED' }])
            .mockResolvedValueOnce([{ id: 7 }])
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ id: 1, roomId: 7, status: 'CHECKED_IN' }])
            .mockResolvedValueOnce([]);

        await expect(service.checkIn(1)).resolves.toEqual({
            id: 1,
            roomId: 7,
            status: 'CHECKED_IN',
        });
        expect(mockManager.query).toHaveBeenNthCalledWith(
            5,
            expect.stringContaining("SET status = 'OCCUPIED'"),
            [7],
        );
    });

    it('records a partial checkout payment and checks out the room in one transaction', async () => {
        mockManager.query
            .mockResolvedValueOnce([{ id: 1, roomId: 7, status: 'CHECKED_IN' }])
            .mockResolvedValueOnce([{ id: 7 }])
            .mockResolvedValueOnce([{ id: 12, total_amount: '100.00', paid_amount: '20.00' }])
            .mockResolvedValueOnce([{ total: '0.00' }])
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ id: 1, roomId: 7, status: 'CHECKED_OUT' }])
            .mockResolvedValueOnce([]);

        await expect(
            service.checkOut(1, { amount: 30, paymentMethod: 'CASH' }),
        ).resolves.toEqual({ id: 1, roomId: 7, status: 'CHECKED_OUT' });

        expect(mockManager.query).toHaveBeenNthCalledWith(
            4,
            expect.stringContaining("status = 'PENDING'"),
            [12],
        );
        expect(mockManager.query).toHaveBeenNthCalledWith(
            5,
            expect.stringContaining('UPDATE invoices'),
            ['50.00', 'PARTIAL', 'CASH', 12],
        );
        expect(mockManager.query).toHaveBeenNthCalledWith(
            6,
            expect.stringContaining('INSERT INTO payment_transactions'),
            [12, '30.00', 'CASH'],
        );
        expect(mockManager.query).toHaveBeenNthCalledWith(
            7,
            expect.stringContaining("SET status = 'CHECKED_OUT'"),
            [1],
        );
        expect(mockManager.query).toHaveBeenNthCalledWith(
            8,
            expect.stringContaining("THEN 'OCCUPIED'"),
            [7],
        );
    });

    it('keeps a room occupied when another booking remains checked in', async () => {
        mockManager.query
            .mockResolvedValueOnce([{ id: 1, roomId: 7, status: 'CHECKED_IN' }])
            .mockResolvedValueOnce([{ id: 7 }])
            .mockResolvedValueOnce([{ id: 12, total_amount: '100.00', paid_amount: '20.00' }])
            .mockResolvedValueOnce([{ id: 1, roomId: 7, status: 'CHECKED_OUT' }])
            .mockResolvedValueOnce([]);

        await service.checkOut(1, { amount: 0, paymentMethod: '' });

        expect(mockManager.query).toHaveBeenNthCalledWith(
            5,
            expect.stringContaining("b.status = 'CHECKED_IN'"),
            [7],
        );
    });

    it('rejects a checkout payment that exceeds the invoice balance', async () => {
        mockManager.query
            .mockResolvedValueOnce([{ id: 1, roomId: 7, status: 'CHECKED_IN' }])
            .mockResolvedValueOnce([{ id: 7 }])
            .mockResolvedValueOnce([{ id: 12, total_amount: '100.00', paid_amount: '20.00' }])
            .mockResolvedValueOnce([{ total: '0.00' }]);

        await expect(
            service.checkOut(1, { amount: 81, paymentMethod: 'CREDIT_DEBIT_CARD' }),
        ).rejects.toThrow(BadRequestException);
        expect(mockManager.query).toHaveBeenCalledTimes(4);
    });

    it('does not let checkout spend an amount already reserved by pending payments', async () => {
        mockManager.query
            .mockResolvedValueOnce([{ id: 1, roomId: 7, status: 'CHECKED_IN' }])
            .mockResolvedValueOnce([{ id: 7 }])
            .mockResolvedValueOnce([{ id: 12, total_amount: '100.00', paid_amount: '20.00' }])
            .mockResolvedValueOnce([{ total: '30.00' }]);

        await expect(
            service.checkOut(1, { amount: 51, paymentMethod: 'CASH' }),
        ).rejects.toThrow(BadRequestException);
        expect(mockManager.query).toHaveBeenCalledTimes(4);
    });
});
