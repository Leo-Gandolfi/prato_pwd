import { Module } from '@nestjs/common';
import { InvoicesController } from './invoices.controller';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [OrdersModule],
  controllers: [InvoicesController],
})
export class InvoicesModule {}
