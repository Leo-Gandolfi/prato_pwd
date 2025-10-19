import { Module } from '@nestjs/common';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { WsModule } from './modules/ws/ws.module';

@Module({
  imports: [OrdersModule, PaymentsModule, InvoicesModule, WsModule],
})
export class AppModule {}
