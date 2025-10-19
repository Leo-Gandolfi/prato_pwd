import { Injectable } from '@nestjs/common';
import { db, Order, OrderStatus } from '../../util/db';
import { randomUUID } from 'crypto';
import { AppGateway } from '../ws/ws.gateway';

@Injectable()
export class OrdersService {
  constructor(private readonly ws: AppGateway) {}

  createOrder(body: any) {
    const id = randomUUID();
    const now = new Date().toISOString();
    const subtotal = body.items?.reduce((a, it) => a + (it.price * it.quantity) + ((it.modifiers?.reduce((m, o) => m + (o.priceExtra || 0), 0) || 0) * it.quantity), 0) || 0;
    const serviceTax = Math.round(subtotal * 0.1);
    const tip = Math.round(subtotal * (body.tipRate || 0));
    const total = subtotal + serviceTax + tip;

    const order: Order = {
      id,
      storeId: body.storeId || 'default',
      tableId: body.tableId || null,
      channel: body.channel || 'mesa',
      items: body.items || [],
      subtotal,
      serviceTax,
      tip,
      total,
      status: 'novo',
      createdAt: now,
      updatedAt: now,
      payment: { status: 'pending' },
      history: [{ at: now, event: 'order.created', data: { total } }],
    };
    db.orders.set(id, order);
    this.ws.emit('order.created', order);
    return order;
  }

  listOrders(status?: OrderStatus) {
    const orders = Array.from(db.orders.values());
    return status ? orders.filter(o => o.status === status) : orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getOrder(id: string) {
    const o = db.orders.get(id);
    if (!o) throw new Error('Order not found');
    return o;
  }

  updateStatus(id: string, status: OrderStatus) {
    const o = this.getOrder(id);
    const now = new Date().toISOString();
    o.status = status;
    o.updatedAt = now;
    o.history.push({ at: now, event: 'order.status', data: { status } });
    db.orders.set(id, o);
    this.ws.emit('order.updated', o);
    return o;
  }

  getHistory(id: string) {
    return this.getOrder(id).history;
  }
}
