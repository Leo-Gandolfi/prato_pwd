import { Controller, Param, Post } from '@nestjs/common';
import { OrdersService } from '../orders/orders.service';
import { db } from '../../util/db';

function randomKey(len: number) {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

@Controller('orders/:id/invoice')
export class InvoicesController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  issue(@Param('id') id: string) {
    const o = this.orders.getOrder(id);
    const now = new Date().toISOString();
    o.invoice = {
      id: randomKey(8),
      type: 'NFC-e',
      status: 'authorized',
      key: randomKey(44),
      number: String(Math.floor(Math.random()*90000)+10000),
      xmlUrl: `https://example.com/nfe/${id}.xml`,
      danfeUrl: `https://example.com/nfe/${id}.pdf`,
    };
    o.history.push({ at: now, event: 'invoice.authorized', data: { key: o.invoice.key } });
    db.orders.set(id, o);
    return { ok: true, invoice: o.invoice };
  }
}
