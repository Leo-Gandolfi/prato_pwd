import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@Body() body: any) {
    return this.orders.createOrder(body);
  }

  @Get()
  list(@Query('status') status?: string) {
    return this.orders.listOrders(status as any);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.orders.getOrder(id);
  }

  @Patch(':id/status')
  patchStatus(@Param('id') id: string, @Body() body: { status: any }) {
    return this.orders.updateStatus(id, body.status);
  }

  @Get(':id/history')
  history(@Param('id') id: string) {
    return this.orders.getHistory(id);
  }
}
