"use client";
import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, Search, X, Plus, Minus, Trash2, Star, Clock } from "lucide-react";
import { io } from "socket.io-client";
import { useSystemTheme } from "../lib/useTheme";

type ModifierOption = { id: string; name: string; priceExtra: number };
type Modifier = { id: string; name: string; type: "single" | "multiple"; max?: number; required?: boolean; options: ModifierOption[] };
type Variant = { id: string; name: string; price: number };
type Product = { id: string; name: string; description?: string; image?: string; categoryId: string; active: boolean; variants: Variant[]; modifiers?: Modifier[]; featured?: boolean };
type Category = { id: string; name: string; order: number };
type CartLine = { uid: string; productId: string; productName: string; variantId: string; variantName: string; quantity: number; unitPrice: number; modifiers: { modifierId: string; optionId: string; name: string; priceExtra: number }[]; note?: string };
type Order = { id: string; tableId?: string; total: number; status: string; createdAt: string };

const categoriesMock: Category[] = [
  { id: "ct_burgers", name: "Burgers", order: 1 },
  { id: "ct_pizzas", name: "Pizzas", order: 2 },
  { id: "ct_drinks", name: "Bebidas", order: 3 },
  { id: "ct_sides", name: "Acomp.", order: 4 }
];

const productsMock: Product[] = [
  { id: "pd_burg_1", name: "Smash da Casa", description: "Carne 120g, queijo, picles, molho especial no brioche.", image: "https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=1400&auto=format&fit=crop", categoryId: "ct_burgers", active: true, featured: true, variants: [{ id: "v_smash_single", name: "120g", price: 2990 }, { id: "v_smash_double", name: "240g", price: 3990 }], modifiers: [{ id: "md_ponto", name: "Ponto da carne", type: "single", required: true, options: [{ id: "op_mal", name: "Mal passado", priceExtra: 0 }, { id: "op_ao", name: "Ao ponto", priceExtra: 0 }, { id: "op_bem", name: "Bem passado", priceExtra: 0 }] }] },
  { id: "pd_pizza_1", name: "Pizza Margherita", description: "Molho pomodoro, fior di latte e manjericão fresco.", image: "https://images.unsplash.com/photo-1541745537413-b804c49a9ba7?q=80&w=1400&auto=format&fit=crop", categoryId: "ct_pizzas", active: true, featured: true, variants: [{ id: "v_pzz_p", name: "Pequena 25cm", price: 4490 }, { id: "v_pzz_m", name: "Média 30cm", price: 5490 }, { id: "v_pzz_g", name: "Grande 35cm", price: 6490 }] },
  { id: "pd_refri_1", name: "Refrigerante Lata", description: "350ml gelado.", image: "https://images.unsplash.com/photo-1600275669439-cf6b74849f4c?q=80&w=1400&auto=format&fit=crop", categoryId: "ct_drinks", active: true, variants: [{ id: "v_refri_cola", name: "Cola", price: 690 }, { id: "v_refri_zero", name: "Cola Zero", price: 690 }, { id: "v_refri_limao", name: "Limão", price: 690 }] },
  { id: "pd_batata_1", name: "Batata Rústica", description: "Porção 300g com alecrim e páprica.", image: "https://images.unsplash.com/photo-1511918984145-48de785d4c4f?q=80&w=1400&auto=format&fit=crop", categoryId: "ct_sides", active: true, variants: [{ id: "v_batata_std", name: "Porção", price: 2190 }] }
];

const BRL = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const uid = () => Math.random().toString(36).slice(2);

export default function MenuApp() {
  const { theme, setTheme } = useSystemTheme();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [selectedMods, setSelectedMods] = useState<Record<string, Set<string>>>({});
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [cart, setCart] = useState<CartLine[]>(() => { try { const raw = localStorage.getItem("cart"); return raw ? JSON.parse(raw) : []; } catch { return []; } });
  useEffect(() => { localStorage.setItem("cart", JSON.stringify(cart)); }, [cart]);
  const [tableId, setTableId] = useState<string | null>(null);
  useEffect(() => { const t = localStorage.getItem("tableId"); if (!t) { localStorage.setItem("tableId", "1"); setTableId("1"); } else setTableId(t); }, []);

  const catalog = useMemo(() => {
    const byCategory = activeCategory === "all" ? productsMock : productsMock.filter(p => p.categoryId === activeCategory);
    const bySearch = search ? byCategory.filter(p => [p.name, p.description].join(" ").toLowerCase().includes(search.toLowerCase())) : byCategory;
    return bySearch.filter(p => p.active);
  }, [activeCategory, search]);

  const summary = useMemo(() => {
    const subtotal = cart.reduce((acc, l) => acc + l.unitPrice * l.quantity + l.modifiers.reduce((m, o) => m + o.priceExtra * l.quantity, 0), 0);
    const serviceTax = Math.round(subtotal * 0.1);
    const total = subtotal + serviceTax;
    return { subtotal, serviceTax, total };
  }, [cart]);

  const API = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3001";
  const [showCart, setShowCart] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    if (!showHistory) return; if (!tableId) return;
    fetch(`${API}/orders`).then(r=>r.json()).then((all)=>{ const filtered = (all||[]).filter((o:any)=> String(o.tableId||"")===String(tableId)); setOrders(filtered); }).catch(()=>{});
    const s = io(API); s.on("order.created", (o:any)=>{ if(String(o.tableId||"")===String(tableId)) setOrders(prev=>[o,...prev]); }); s.on("order.updated", (o:any)=>{ if(String(o.tableId||"")!==String(tableId)) return; setOrders(prev=>prev.map(p=>p.id===o.id?o:p)); });
    return ()=>{ s.close(); };
  }, [showHistory, tableId, API]);

  const addToCart = () => {
    if (!modalProduct || !selectedVariant) return;
    const v = modalProduct.variants.find(x=>x.id===selectedVariant)!;
    const requiredMissing = (modalProduct.modifiers||[]).filter(m=>m.required).some(m=>!selectedMods[m.id]||selectedMods[m.id].size===0);
    if (requiredMissing) { alert("Selecione as opções obrigatórias."); return; }
    const exceeded = (modalProduct.modifiers||[]).filter(m=>m.type==='multiple'&&m.max).some(m=>(selectedMods[m.id]?.size||0)>(m.max||Infinity));
    if (exceeded) { alert("Você selecionou mais opções do que o permitido."); return; }
    const mods: CartLine["modifiers"] = [];
    (modalProduct.modifiers||[]).forEach(m=>{ (selectedMods[m.id]||new Set()).forEach(opId=>{ const op=m.options.find(o=>o.id===opId)!; mods.push({ modifierId:m.id, optionId:op.id, name:`${m.name}: ${op.name}`, priceExtra:op.priceExtra }); }); });
    setCart(prev=>[...prev,{ uid: uid(), productId: modalProduct.id, productName: modalProduct.name, variantId: v.id, variantName: v.name, quantity, unitPrice: v.price, modifiers: mods, note: note||undefined }]);
    closeModal();
  };

  const checkout = async () => {
    if (cart.length===0 || !tableId) return;
    const items = cart.map(l=>({ productId:l.productId, name:l.productName, variant:l.variantName, quantity:l.quantity, price:l.unitPrice, modifiers:l.modifiers.map(m=>({name:m.name, priceExtra:m.priceExtra})), note:l.note }));
    try {
      const res = await fetch(`${API}/orders`, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ storeId:"default", tableId, channel:"mesa", items }) });
      await res.json();
      setCart([]); setShowCart(false); setShowHistory(true);
    } catch { alert("Falha ao criar pedido."); }
  };

  const openModal = (p: Product) => { setModalProduct(p); setSelectedVariant(p.variants[0]?.id||null); setSelectedMods({}); setQuantity(1); setNote(""); };
  const closeModal = () => { setModalProduct(null); setSelectedVariant(null); setSelectedMods({}); setQuantity(1); setNote(""); };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-white/70 dark:supports-[backdrop-filter]:bg-neutral-900/60 border-b border-neutral-200 dark:border-neutral-800">
        <div className="container py-3 flex items-center gap-2">
          <div className="flex items-center gap-2 mr-1">
            <div className="w-8 h-8 rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-600" />
            <span className="font-semibold">Prato</span>
          </div>
          <div className="text-xs sm:text-sm px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800">Mesa {tableId||"?"}</div>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-5 w-5 opacity-60" />
            <input placeholder="Buscar itens, sabores, etc." value={search} onChange={e=>setSearch(e.target.value)} className="w-full pl-10 pr-3 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 outline-none focus:ring-2 focus:ring-fuchsia-500" />
          </div>
          <button onClick={()=>setShowHistory(true)} className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-2"><Clock className="h-5 w-5" /><span className="hidden sm:inline text-sm">Histórico</span></button>
          <button onClick={()=>setShowCart(true)} className="relative p-2 rounded-xl border border-neutral-200 dark:border-neutral-700"><ShoppingCart className="h-5 w-5" />{cart.length>0 && <span className="absolute -top-1 -right-1 text-[10px] bg-fuchsia-600 text-white rounded-full px-1.5 py-0.5">{cart.length}</span>}</button>
        </div>
      </header>

      <main className="container py-4">
        <CategoryPills categories={[{ id:"all", name:"Tudo", order:0 }, ...categoriesMock]} active={activeCategory} onChange={setActiveCategory} />
        {activeCategory==="all" && (
          <div className="my-5">
            <h2 className="text-lg sm:text-xl font-semibold mb-3 flex items-center gap-2"><Star className="h-5 w-5" /> Em destaque</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {productsMock.filter(p=>p.featured).map(p=>(<ProductCard key={p.id} p={p} onClick={()=>openModal(p)} />))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {catalog.map(p=>(<ProductCard key={p.id} p={p} onClick={()=>openModal(p)} />))}
        </div>
      </main>

      <AnimatePresence>{modalProduct && (
        <ItemModal product={modalProduct} selectedVariant={selectedVariant} setSelectedVariant={setSelectedVariant} selectedMods={selectedMods} onSelectOption={(m,id)=>setSelectedMods(prev=>{const s=new Set(prev[m.id]||[]); if(m.type==='single') return {...prev,[m.id]:new Set([id])}; if(s.has(id)) s.delete(id); else s.add(id); return {...prev,[m.id]:s};})} quantity={quantity} setQuantity={setQuantity} note={note} setNote={setNote} onClose={closeModal} onAdd={addToCart} />
      )}</AnimatePresence>

      <AnimatePresence>
        {showCart && (
          <SideDrawer title="Seu pedido" onClose={() => setShowCart(false)}>
            <CartPanel cart={cart} onRemove={uid => setCart(prev => prev.filter(l => l.uid !== uid))} onUpdateQty={(uid, q) => setCart(prev => prev.map(l => (l.uid === uid ? { ...l, quantity: Math.max(1, q) } : l)))} subtotal={summary.subtotal} serviceTax={summary.serviceTax} total={summary.total} onCheckout={checkout} />
          </SideDrawer>
        )}
      </AnimatePresence>

      <AnimatePresence>{showHistory && (
        <SideDrawer title={`Histórico da mesa ${tableId||""}`} onClose={()=>setShowHistory(false)}>
          <HistoryList orders={orders} />
        </SideDrawer>
      )}</AnimatePresence>

      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-6 mt-8"><div className="container text-sm opacity-70">© {new Date().getFullYear()} Prato</div></footer>
    </div>
  );
}

function CategoryPills({ categories, active, onChange }: { categories: Category[]; active: string; onChange: (id: string)=>void }) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
      {categories.sort((a,b)=>a.order-b.order).map(c=> (
        <button key={c.id} onClick={()=>onChange(c.id)} className={`px-3 sm:px-4 h-9 rounded-full border text-sm whitespace-nowrap transition-all ${active===c.id? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 dark:border-white' : 'bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700'}`}>{c.name}</button>
      ))}
    </div>
  );
}

function ProductCard({ p, onClick }: { p: Product; onClick: ()=>void }) {
  return (
    <motion.button onClick={onClick} whileHover={{ y: -2 }} className="text-left rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm hover:shadow-md">
      <div className="aspect-[4/3] bg-neutral-200 dark:bg-neutral-800">{p.image && <img src={p.image} alt="" className="w-full h-full object-cover" />}</div>
      <div className="p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold leading-tight text-sm sm:text-base">{p.name}</h3>
          <span className="text-xs sm:text-sm opacity-70">{BRL(p.variants[0]?.price||0)}</span>
        </div>
        {p.description && <p className="text-xs sm:text-sm opacity-80 mt-1 line-clamp-2">{p.description}</p>}
      </div>
    </motion.button>
  );
}

function ItemModal({
  product,
  selectedVariant,
  setSelectedVariant,
  selectedMods,
  onSelectOption,
  quantity,
  setQuantity,
  note,
  setNote,
  onClose,
  onAdd
}: {
  product: Product;
  selectedVariant: string | null;
  setSelectedVariant: (id: string) => void;
  selectedMods: Record<string, Set<string>>;
  onSelectOption: (m: Modifier, opId: string) => void;
  quantity: number;
  setQuantity: (q: number) => void;
  note: string;
  setNote: (s: string) => void;
  onClose: () => void;
  onAdd: () => void;
}) {
  const priceBase = useMemo(() => product.variants.find(v => v.id === selectedVariant)?.price || 0, [product, selectedVariant]);
  const extras = useMemo(() => {
    let sum = 0;
    (product.modifiers || []).forEach(m => {
      (selectedMods[m.id] || new Set()).forEach(opId => {
        const op = m.options.find(o => o.id === opId);
        if (op) sum += op.priceExtra;
      });
    });
    return sum;
  }, [product, selectedMods]);

  const lineTotal = (priceBase + extras) * quantity;

  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* Fundo escurecido */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Conteúdo centralizado */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 25 }}
        className="relative z-10 w-full max-w-lg bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Cabeçalho */}
        {product.image && (
          <div className="aspect-[16/9] bg-neutral-200 dark:bg-neutral-800">
            <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="p-5 overflow-y-auto flex-1">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <h3 className="text-lg sm:text-xl font-semibold">{product.name}</h3>
              {product.description && <p className="opacity-80 mt-1 text-sm">{product.description}</p>}
            </div>
            <button onClick={onClose} className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-700">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Variantes */}
          <div className="mt-3">
            <p className="text-sm font-medium mb-2">Tamanho / Variante</p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map(v => (
                <button
                  key={v.id}
                  onClick={() => setSelectedVariant(v.id)}
                  className={`px-3 h-9 rounded-xl border text-sm ${
                    selectedVariant === v.id
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 dark:border-white"
                      : "bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                  }`}
                >
                  {v.name} · {BRL(v.price)}
                </button>
              ))}
            </div>
          </div>

          {/* Modificadores */}
          {(product.modifiers || []).map(m => (
            <div key={m.id} className="mt-5">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">{m.name}</p>
                {m.required && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">
                    obrigatório
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {m.options.map(op => {
                  const active = selectedMods[m.id]?.has(op.id) || false;
                  return (
                    <button
                      key={op.id}
                      onClick={() => onSelectOption(m, op.id)}
                      className={`px-3 h-9 rounded-xl border text-sm transition-all ${
                        active
                          ? "bg-fuchsia-600 text-white border-fuchsia-600"
                          : "bg-neutral-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                      }`}
                    >
                      {op.name}
                      {op.priceExtra > 0 && <span className="opacity-80"> · +{BRL(op.priceExtra)}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Observações */}
          <div className="mt-5 grid grid-cols-[1fr_auto] gap-3 items-end">
            <div>
              <label className="text-sm font-medium">Observações</label>
              <input
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Ex.: sem cebola…"
                className="mt-1 w-full h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 px-3 outline-none focus:ring-2 focus:ring-fuchsia-500"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-700">
                <Minus className="h-5 w-5" />
              </button>
              <span className="w-10 text-center font-semibold">{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-700">
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Rodapé */}
        <div className="p-5 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="text-sm opacity-80">
            <div>Subtotal: <b>{BRL(priceBase + extras)}</b></div>
            {quantity > 1 && <div>Qtd x{quantity} → <b>{BRL(lineTotal)}</b></div>}
          </div>
          <button onClick={onAdd} className="h-11 px-4 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-semibold">
            Adicionar {BRL(lineTotal)}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}


function BottomSheet({ children, onClose }: { children: React.ReactNode; onClose:()=>void }) {
  return (
    <motion.div className="fixed inset-0 z-50" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <motion.div initial={{ y: 300 }} animate={{ y: 0 }} exit={{ y: 300 }} transition={{ type:"spring", stiffness:260, damping:22 }} className="absolute left-1/2 bottom-0 -translate-x-1/2 w-full sm:w-[640px] rounded-t-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl">
        <div className="p-4">
          <div className="h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700 mx-auto mb-3" />
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}

function SideDrawer({ title, children, onClose }: { title:string; children:React.ReactNode; onClose:()=>void }) {
  return (
    <motion.div className="fixed inset-0 z-50" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <motion.div initial={{ x: 360 }} animate={{ x: 0 }} exit={{ x: 360 }} transition={{ type:"spring", stiffness:260, damping:22 }} className="absolute right-0 top-0 h-full w-[92vw] max-w-sm bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 shadow-2xl">
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between"><h3 className="font-semibold">{title}</h3><button onClick={onClose} className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-700"><X className="h-5 w-5" /></button></div>
        <div className="p-4 overflow-y-auto h-[calc(100%-64px)] no-scrollbar">{children}</div>
      </motion.div>
    </motion.div>
  );
}

function HistoryList({ orders }: { orders: Order[] }) {
  return (
    <div className="space-y-3">
      {orders.length===0 ? <p className="opacity-70">Nenhum pedido para esta mesa.</p> : orders.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(o=> (
        <div key={o.id} className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 bg-white dark:bg-neutral-900">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold">Pedido {o.id.slice(0,8).toUpperCase()}</div>
              <div className="text-xs opacity-70">{new Date(o.createdAt).toLocaleString("pt-BR")}</div>
            </div>
            <div className="text-right">
              <div className="text-sm font-semibold">{BRL(o.total)}</div>
              <div className="text-xs"><span className="px-2 py-0.5 rounded-full border">{o.status}</span></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CartPanel({ cart, onRemove, onUpdateQty, subtotal, serviceTax, total, onCheckout }: { cart: CartLine[]; onRemove:(uid:string)=>void; onUpdateQty:(uid:string,q:number)=>void; subtotal:number; serviceTax:number; total:number; onCheckout:()=>void }) {
  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-lg">Seu pedido</h3>
      {cart.length===0 ? <p className="text-sm opacity-70">Seu carrinho está vazio.</p> : (
        <div className="flex flex-col gap-3">
          {cart.map(line=> (
            <div key={line.uid} className="rounded-xl border p-3 border-neutral-200 dark:border-neutral-800">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium leading-tight text-sm sm:text-base">{line.productName} <span className="opacity-70">· {line.variantName}</span></div>
                  <div className="text-xs sm:text-sm opacity-80">{BRL(line.unitPrice)} {line.modifiers.length>0 && <span className='opacity-60'>+ extras</span>}</div>
                  {line.note && <div className="text-xs mt-1 opacity-70">Obs: {line.note}</div>}
                </div>
                <div className="text-right">
                  <div className="font-semibold text-sm sm:text-base">{BRL((line.unitPrice + line.modifiers.reduce((s,m)=>s+m.priceExtra,0))*line.quantity)}</div>
                  <div className="flex items-center gap-2 justify-end mt-1">
                    <button onClick={()=>onUpdateQty(line.uid, line.quantity-1)} className="p-1 rounded-lg border border-neutral-200 dark:border-neutral-700"><Minus className="h-4 w-4" /></button>
                    <span className="w-6 text-center text-sm">{line.quantity}</span>
                    <button onClick={()=>onUpdateQty(line.uid, line.quantity+1)} className="p-1 rounded-lg border border-neutral-200 dark:border-neutral-700"><Plus className="h-4 w-4" /></button>
                    <button onClick={()=>onRemove(line.uid)} className="p-1 rounded-lg border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-300 ml-1"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3 text-sm">
            <div className="flex items-center justify-between py-1"><span className="opacity-80">Subtotal</span><span>{BRL(subtotal)}</span></div>
            <div className="flex items-center justify-between py-1"><span className="opacity-80">Taxa de serviço (10%)</span><span>{BRL(serviceTax)}</span></div>
            <div className="flex items-center justify-between py-1"><span className="opacity-80 font-semibold">Total</span><span className="font-semibold">{BRL(total)}</span></div>
          </div>
          <button onClick={onCheckout} className="h-11 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-semibold">Finalizar pedido</button>
        </div>
      )}
    </div>
  );
}
