import { BadRequestException, Controller, Get, Post, Patch, Param, Body, HttpCode, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '../auth/users.service.js';
import { BookingsService } from './bookings.service.js';

@Can.Anyone()
@Controller('reservations')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  async findAll(@CurrentUser() user: User | null) {
    if (!user) throw new UnauthorizedException();
    this.assertReservationAccess(user);
    if (user.role === 'GUEST' && !user.guestId) throw new UnauthorizedException();
    return this.bookingsService.findAll(user.role === 'GUEST' ? user.guestId : undefined);
  }

  @Post()
  @HttpCode(201)
  async createBooking(
    @CurrentUser() user: User | null,
    @Body() dto: {
      guestId?: number;
      roomId: number;
      checkIn: string;
      checkOut: string;
      guestCount?: number;
    },
  ) {
    if (!user) throw new UnauthorizedException();
    this.assertReservationAccess(user);
    const guestId = user.role === 'GUEST' ? user.guestId : dto.guestId;
    if (!guestId) throw new BadRequestException('A guest profile is required to create a reservation');
    return this.bookingsService.createBooking({ ...dto, guestId }, user.id);
  }

  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: User | null,
    @Param('id') id: string,
    @Body() dto: { status: string; amount?: number; paymentMethod?: string },
  ) {
    if (!user) throw new UnauthorizedException();
    this.assertReservationAccess(user);
    const bookingId = Number(id);
    const { status } = dto;
    if (user.role === 'GUEST' && status !== 'CANCELED') {
      throw new ForbiddenException('Customers can only cancel their own reservations');
    }

    switch (status) {
      case 'CHECKED_IN':
        return this.bookingsService.checkIn(bookingId);
      case 'CHECKED_OUT':
        if (typeof dto.amount !== 'number') {
          throw new BadRequestException('Enter the amount collected at checkout');
        }
        return this.bookingsService.checkOut(bookingId, {
          amount: dto.amount,
          paymentMethod: dto.paymentMethod ?? '',
        });
      case 'CANCELED':
        return this.bookingsService.cancelBooking(
          bookingId,
          user.role === 'GUEST' ? user.guestId : undefined,
        );
      default:
        throw new BadRequestException('Invalid reservation status');
    }
  }

  private assertReservationAccess(user: User) {
    if (!['ADMIN', 'RECEPTIONIST', 'GUEST'].includes(user.role)) {
      throw new ForbiddenException('Housekeeping accounts cannot manage reservations');
    }
  }
}