import { BadRequestException, Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { StaffPolicy } from '../auth/staff.policy.js';
import { BillingService } from './billing.service.js';

@Can(StaffPolicy, 'authorize')
@Controller('invoices')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  async findAll() {
    return this.billingService.findAll();
  }

  @Get(':invoiceId/transactions')
  async findTransactions(@Param('invoiceId') invoiceId: string) {
    return this.billingService.findTransactions(this.parseId(invoiceId, 'invoice'));
  }

  @Post(':invoiceId/payments')
  @HttpCode(201)
  async recordPayment(
    @Param('invoiceId') invoiceId: string,
    @Body() dto: { amount: number; paymentMethod: string },
  ) {
    return this.billingService.recordPayment(this.parseId(invoiceId, 'invoice'), dto);
  }

  private parseId(value: string, label: string) {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(`A valid ${label} ID is required`);
    }
    return id;
  }
}