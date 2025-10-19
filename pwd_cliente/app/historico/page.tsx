"use client";
import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";

type Order = { id: string; total: number; status: string; createdAt: string; payment?: { method?: string; status?: string } };
const BRL = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Historico() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tableId, setTableId] = useState<string | null>(null);
  const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3001";

  useEffect(() => { const t = localStorage.getItem("tableId"); setTableId(t); }, []);

  useEffect(() => {
    if (!tableId) return;
    fetch(`${API}/orders`).then(r => r.json()).then((all) => {
      const filtered = (all || []).filter((o: any) => String(o.tableId || "") === String(tableId));
      setOrders(filtered);
    }).catch(() => {});
    const s = io(API);
    s.on("order.created", (o: any) => { if (String(o.tableId || "") === String(tableId)) setOrders(prev => [o, ...prev]); });
    s.on("order.updated", (o: any) => { if (String(o.tableId || "") !== String(tableId)) return; setOrders(prev => prev.map(p => (p.id === o.id ? o : p))); });
    return () => { s.close(); };
  }, [tableId, API]);

  const empty = !tableId || orders.length === 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-semibold">Histórico da mesa {tableId || "?"}</h1>
      {empty ? (
        <p className="mt-4 opacity-70">Nenhum pedido encontrado para esta mesa.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {orders.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(o => (
            <div key={o.id} className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 bg-white dark:bg-neutral-900">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-semibold">Pedido {o.id.slice(0,8).toUpperCase()}</div>
                  <div className="text-sm opacity-70">{new Date(o.createdAt).toLocaleString("pt-BR")}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{BRL(o.total)}</div>
                  <div className="text-sm"><span className="px-2 py-0.5 rounded-full border">{o.status}</span></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
