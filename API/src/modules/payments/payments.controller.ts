import { Body, Controller, Param, Post } from '@nestjs/common';
import { OrdersService } from '../orders/orders.service';
import { db } from '../../util/db';
import { randomUUID } from 'crypto';

@Controller('orders/:id/pay')
export class PaymentsController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  pay(@Param('id') id: string, @Body() body: { method: 'PIX'|'CARD'|'CASH'; amount: number }) {
    const o = this.orders.getOrder(id);
    const now = new Date().toISOString();
    const txid = randomUUID();
    o.payment = { method: body.method, amount: body.amount, status: 'paid', txid };
    o.history.push({ at: now, event: 'order.paid', data: { method: body.method, txid } });
    db.orders.set(id, o);
    return { ok: true, order: o };
  }
}
