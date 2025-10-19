# Prato API (Mock)

API mock para o ecossistema **Prato**.

## Rodando localmente

```bash
npm install
npm run start:dev
```

Servirá em: `http://localhost:3001`

### Endpoints

- `POST /orders` cria pedido
- `GET /orders?status=novo|preparo|pronto|entregue` lista pedidos
- `GET /orders/:id` detalhe do pedido
- `PATCH /orders/:id/status` atualiza status
- `GET /orders/:id/history` histórico de eventos
- `POST /orders/:id/pay` registra pagamento (`method: PIX|CARD|CASH`, `amount`)
- `POST /orders/:id/invoice` emite NFC-e (mock)

### WebSocket

Namespace padrão. Conecte em `ws://localhost:3001` com Socket.IO.
Eventos emitidos:

- `order.created`
- `order.updated`
