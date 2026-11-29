import { BadRequestException, Body, Controller, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { BillingService } from './billing.service.js';

@Can.Anyone()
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

  @Patch(':invoiceId/payments/:transactionId/simulate')
  @HttpCode(200)
  async simulatePaymentResult(
    @Param('invoiceId') invoiceId: string,
    @Param('transactionId') transactionId: string,
    @Body() dto: { status: 'PAID' | 'FAILED' },
  ) {
    return this.billingService.simulatePaymentResult(
      this.parseId(invoiceId, 'invoice'),
      this.parseId(transactionId, 'transaction'),
      dto.status,
    );
  }

  @Post(':invoiceId/payments/:transactionId/refund')
  @HttpCode(201)
  async refundPayment(
    @Param('invoiceId') invoiceId: string,
    @Param('transactionId') transactionId: string,
    @Body() dto: { amount: number },
  ) {
    return this.billingService.refundPayment(
      this.parseId(invoiceId, 'invoice'),
      this.parseId(transactionId, 'transaction'),
      dto.amount,
    );
  }

  private parseId(value: string, label: string) {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(`A valid ${label} ID is required`);
    }
    return id;
  }
}