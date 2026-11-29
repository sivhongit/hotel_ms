import { BadRequestException, Controller, Get, Post, Patch, Param, Body, HttpCode } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { BookingsService } from './bookings.service.js';

@Can.Anyone()
@Controller('reservations')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  async findAll() {
    return this.bookingsService.findAll();
  }

  @Post()
  @HttpCode(201)
  async createBooking(@Body() dto: { guestId: number; roomId: number; checkIn: string; checkOut: string }) {
    // For now using a dummy userId of 1 - in real app, get from current user
    return this.bookingsService.createBooking(dto, 1);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: { status: string; amount?: number; paymentMethod?: string },
  ) {
    const bookingId = Number(id);
    const { status } = dto;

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
        return this.bookingsService.cancelBooking(bookingId);
      default:
        throw new Error('Invalid status');
    }
  }
}