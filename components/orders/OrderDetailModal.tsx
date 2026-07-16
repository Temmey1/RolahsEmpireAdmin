'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, MessageCircle, ExternalLink, Copy, Check, Plus, Minus, Trash2,
  Search, History, CheckCircle2, Clock, Package, Truck, XCircle, RotateCcw,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { formatPrice, formatDate, settingsApi, ordersApi, productsApi, publicOrderUrl } from '@/lib/api';
import { Order, OrderItem, Product, OrderEditLog } from '@/types';
import { buildWhatsAppText } from '@/lib/whatsapp';

const STATUS_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'DELIVERED'] as const;
const STATUS_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  PENDING:    { label: 'Order Received', icon: Clock,        color: '#f59e0b' },
  CONFIRMED:  { label: 'Confirmed',      icon: CheckCircle2, color: '#10b981' },
  PROCESSING: { label: 'Being Prepared', icon: Package,      color: '#3b82f6' },
  DELIVERED:  { label: 'Delivered',      icon: CheckCircle2, color: '#22c55e' },
  CANCELLED:  { label: 'Cancelled',      icon: XCircle,      color: '#ef4444' },
};

export default function OrderDetailModal({ order: initialOrder, onClose }: { order: Order; onClose: () => void }) {
  const qc = useQueryClient();
  const [order, setOrder] = useState(initialOrder);
  const [copied, setCopied] = useState(false);
  const [editingItems, setEditingItems] = useState(false);
  const [draftItems, setDraftItems] = useState<OrderItem[]>(order.items);
  const [savingItems, setSavingItems] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: settingsApi.getAll });
  const { data: products = [] } = useQuery<Product[]>({ queryKey: ['products'], queryFn: productsApi.getAll, enabled: editingItems });
  const { data: logs = [], isLoading: logsLoading } = useQuery<OrderEditLog[]>({
    queryKey: ['orderLogs', order.id],
    queryFn: () => ordersApi.getLogs(order.id),
    enabled: showHistory,
  });

  const waNum = settings?.whatsappNumber || '2348000000000';
  const waText = buildWhatsAppText(order);
  const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(waText)}`;
  const publicUrl = publicOrderUrl(order.publicToken);

  const refreshOrders = () => qc.invalidateQueries({ queryKey: ['orders'] });

  const setStatus = async (status: string) => {
    if (status === order.status) return;
    setSavingStatus(true);
    try {
      const updated = await ordersApi.update(order.id, { status });
      setOrder(updated);
      toast.success(`Order marked as ${status.toLowerCase()}`);
      refreshOrders();
      qc.invalidateQueries({ queryKey: ['orderLogs', order.id] });
    } catch {
      toast.error('Failed to update status');
    } finally {
      setSavingStatus(false);
    }
  };

  const copyLink = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('Public order link copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const startEditingItems = () => {
    setDraftItems(order.items.map(i => ({ ...i })));
    setEditingItems(true);
  };

  const updateQty = (idx: number, qty: number) => {
    if (qty < 1) return;
    setDraftItems(items => items.map((it, i) => (i === idx ? { ...it, qty } : it)));
  };

  const removeDraftItem = (idx: number) => {
    setDraftItems(items => items.filter((_, i) => i !== idx));
  };

  const addProduct = (p: Product) => {
    setDraftItems(items => [
      ...items,
      { id: `new-${p.id}-${Date.now()}`, productId: p.id, name: p.name, price: p.price, qty: 1, image: p.images?.[0] },
    ]);
    setProductSearch('');
  };

  const saveItems = async () => {
    if (!draftItems.length) return toast.error('An order must contain at least one item');
    setSavingItems(true);
    try {
      const updated = await ordersApi.update(order.id, {
        items: draftItems.map(i => ({
          productId: i.productId,
          name: i.name,
          price: i.price,
          qty: i.qty,
          size: i.size,
          color: i.color,
          image: i.image,
        })),
      });
      setOrder(updated);
      setEditingItems(false);
      toast.success('Order items updated');
      refreshOrders();
      qc.invalidateQueries({ queryKey: ['orderLogs', order.id] });
    } catch {
      toast.error('Failed to update items');
    } finally {
      setSavingItems(false);
    }
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) && productSearch.length > 0
  ).slice(0, 6);

  const draftSubtotal = draftItems.reduce((s, i) => s + i.price * i.qty, 0);
  const currentStepIdx = STATUS_STEPS.indexOf(order.status as any);

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-4" onClick={onClose}>
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl w-full max-w-[650px] max-h-[90vh] overflow-y-auto">

          <div className="sticky top-0 bg-[var(--surface)] flex items-center justify-between px-6 py-4 border-b border-[var(--border)] z-10">
            <h2 className="text-lg font-semibold text-[var(--text)]">Order {order.orderNumber}</h2>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-[var(--bg3)] flex items-center justify-center text-[var(--text2)] hover:text-[var(--text)]"><X size={16} /></button>
          </div>

          <div className="p-6 flex flex-col gap-6">

            {/* Public link */}
            {publicUrl && (
              <div className="flex items-center justify-between gap-2 bg-[var(--bg3)] rounded-lg px-4 py-2.5 text-xs">
                <span className="text-[var(--text3)] truncate">{publicUrl}</span>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={copyLink} className="p-1.5 rounded-md text-[var(--text2)] hover:text-[var(--gold)] hover:bg-[var(--bg2)] transition-all" title="Copy link">
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                  <a href={publicUrl} target="_blank" rel="noreferrer" className="p-1.5 rounded-md text-[var(--text2)] hover:text-[var(--gold)] hover:bg-[var(--bg2)] transition-all" title="Open public order page">
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            )}

            {/* Status stepper + actions */}
            <Section title="Order Progress">
              {order.status === 'CANCELLED' ? (
                <div className="flex items-center justify-between bg-red-400/10 rounded-lg px-4 py-3">
                  <span className="text-red-400 text-sm font-semibold flex items-center gap-2"><XCircle size={16} /> Order Cancelled</span>
                  <button onClick={() => setStatus('PENDING')} disabled={savingStatus}
                    className="flex items-center gap-1.5 text-xs border border-[var(--border)] px-3 py-1.5 rounded-lg text-[var(--text2)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all disabled:opacity-50">
                    <RotateCcw size={12} /> Reopen Order
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between relative mb-4 px-2">
                    <div className="absolute top-4 left-2 right-2 h-0.5 bg-[var(--border)]" />
                    <div className="absolute top-4 left-2 h-0.5 bg-[var(--gold)] transition-all duration-500"
                      style={{ width: currentStepIdx >= 0 ? `calc(${(currentStepIdx / (STATUS_STEPS.length - 1)) * 100}% - 4px)` : '0%' }} />
                    {STATUS_STEPS.map((step, i) => {
                      const done = i <= currentStepIdx;
                      const cfg = STATUS_CONFIG[step];
                      return (
                        <button key={step} onClick={() => setStatus(step)} disabled={savingStatus}
                          className="flex flex-col items-center gap-1.5 relative z-10 disabled:cursor-wait">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center transition-all"
                            style={{ backgroundColor: done ? '#C9A84C' : 'var(--bg3)', border: `2px solid ${done ? '#C9A84C' : 'var(--border)'}` }}>
                            {done ? <CheckCircle2 size={14} color="#000" /> : <div className="w-2 h-2 rounded-full bg-[var(--border)]" />}
                          </div>
                          <span className="text-[0.6rem] uppercase tracking-wide text-center" style={{ color: done ? 'var(--gold)' : 'var(--text3)' }}>{cfg.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {currentStepIdx < STATUS_STEPS.length - 1 && (
                      <button onClick={() => setStatus(STATUS_STEPS[currentStepIdx + 1])} disabled={savingStatus}
                        className="px-4 py-2 rounded-lg bg-[var(--gold)] text-black text-xs font-semibold hover:bg-[var(--gold-light)] transition-all disabled:opacity-50">
                        Move to {STATUS_CONFIG[STATUS_STEPS[currentStepIdx + 1]].label} →
                      </button>
                    )}
                    <button onClick={() => setStatus('CANCELLED')} disabled={savingStatus}
                      className="px-4 py-2 rounded-lg border border-red-400/30 text-red-400 text-xs font-semibold hover:bg-red-400/10 transition-all disabled:opacity-50">
                      Cancel Order
                    </button>
                  </div>
                </>
              )}
            </Section>

            <Section title="Customer Info">
              <div className="grid grid-cols-2 gap-3">
                <DItem label="Name" value={order.customerName} />
                <DItem label="Phone" value={order.customerPhone} />
                <DItem label="Email" value={order.customerEmail || '—'} />
                <DItem label="Delivery Type" value={order.deliveryType} capitalize />
                {order.customerAddress && <DItem label="Address" value={order.customerAddress} span2 />}
              </div>
            </Section>

            <Section title="Order Items" action={!editingItems && (
              <button onClick={startEditingItems} className="text-xs text-[var(--gold)] hover:text-[var(--gold-light)] transition-colors">Edit Items</button>
            )}>
              {editingItems ? (
                <div className="flex flex-col gap-3">
                  {draftItems.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-3 text-sm py-2 border-b border-[var(--border)] last:border-0">
                      <div className="flex-1 min-w-0">
                        <p className="text-[var(--text)] truncate">{item.name}</p>
                        {(item.size || item.color) && (
                          <p className="text-xs text-[var(--text3)]">{[item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`].filter(Boolean).join(' · ')}</p>
                        )}
                        <p className="text-xs text-[var(--text3)]">{formatPrice(item.price)} each</p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button onClick={() => updateQty(idx, item.qty - 1)} className="w-6 h-6 rounded bg-[var(--bg3)] flex items-center justify-center text-[var(--text2)] hover:text-[var(--gold)]"><Minus size={12} /></button>
                        <span className="w-6 text-center text-[var(--text)]">{item.qty}</span>
                        <button onClick={() => updateQty(idx, item.qty + 1)} className="w-6 h-6 rounded bg-[var(--bg3)] flex items-center justify-center text-[var(--text2)] hover:text-[var(--gold)]"><Plus size={12} /></button>
                      </div>
                      <span className="font-semibold text-[var(--text)] w-20 text-right flex-shrink-0">{formatPrice(item.price * item.qty)}</span>
                      <button onClick={() => removeDraftItem(idx)} className="text-[var(--text3)] hover:text-red-400 flex-shrink-0"><Trash2 size={14} /></button>
                    </div>
                  ))}

                  {/* Add product */}
                  <div className="relative mt-1">
                    <div className="flex items-center gap-2 bg-[var(--bg3)] rounded-lg px-3 py-2">
                      <Search size={13} className="text-[var(--text3)]" />
                      <input value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="Search products to add..."
                        className="bg-transparent border-0 outline-none text-sm text-[var(--text)] flex-1 p-0" />
                    </div>
                    {filteredProducts.length > 0 && (
                      <div className="absolute z-20 mt-1 w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg overflow-hidden shadow-lg max-h-56 overflow-y-auto">
                        {filteredProducts.map(p => (
                          <button key={p.id} onClick={() => addProduct(p)}
                            className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-[var(--bg3)] transition-all">
                            {p.images?.[0] ? <img src={p.images[0]} className="w-8 h-8 rounded object-cover flex-shrink-0" /> : <div className="w-8 h-8 rounded bg-[var(--bg3)] flex-shrink-0" />}
                            <span className="flex-1 text-sm text-[var(--text)] truncate">{p.name}</span>
                            <span className="text-xs text-[var(--gold)]">{formatPrice(p.price)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between text-sm font-semibold pt-2 border-t border-[var(--border)]">
                    <span className="text-[var(--text2)]">New Subtotal</span>
                    <span className="text-[var(--gold)]">{formatPrice(draftSubtotal)}</span>
                  </div>

                  <div className="flex gap-2 mt-1">
                    <button onClick={saveItems} disabled={savingItems}
                      className="flex-1 px-4 py-2 rounded-lg bg-[var(--gold)] text-black text-xs font-semibold hover:bg-[var(--gold-light)] transition-all disabled:opacity-50">
                      {savingItems ? 'Saving...' : 'Save Items'}
                    </button>
                    <button onClick={() => setEditingItems(false)} className="flex-1 px-4 py-2 rounded-lg border border-[var(--border)] text-[var(--text2)] text-xs hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                order.items.map(item => (
                  <div key={item.id} className="flex justify-between text-sm py-2 border-b border-[var(--border)] last:border-0">
                    <div>
                      <p className="text-[var(--text)]">{item.name}</p>
                      {(item.size || item.color) && (
                        <p className="text-xs text-[var(--text3)]">{[item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`].filter(Boolean).join(' · ')}</p>
                      )}
                    </div>
                    <span className="font-semibold text-[var(--text)]">{item.qty} × {formatPrice(item.price)} = {formatPrice(item.price * item.qty)}</span>
                  </div>
                ))
              )}
            </Section>

            <Section title="Invoice">
              <div className="flex justify-between text-sm py-1"><span className="text-[var(--text2)]">Subtotal</span><span className="text-[var(--text)]">{formatPrice(order.totalAmount - order.locationFee)}</span></div>
              {order.locationFee > 0 && <div className="flex justify-between text-sm py-1"><span className="text-[var(--text2)]">Delivery ({order.locationName})</span><span className="text-[var(--text)]">{formatPrice(order.locationFee)}</span></div>}
              <div className="flex justify-between pt-2 border-t border-[var(--border)] font-bold"><span className="text-[var(--text)]">TOTAL</span><span className="text-[var(--gold)]">{formatPrice(order.totalAmount)}</span></div>
            </Section>

            {/* Edit history */}
            <div>
              <button onClick={() => setShowHistory(s => !s)}
                className="flex items-center gap-2 text-[0.68rem] tracking-[0.2em] uppercase text-[var(--gold)] mb-3 pb-2 border-b border-[var(--border)] w-full">
                <History size={13} /> Order Edit History {showHistory ? '▲' : '▼'}
              </button>
              {showHistory && (
                logsLoading ? (
                  <p className="text-xs text-[var(--text3)]">Loading history...</p>
                ) : logs.length === 0 ? (
                  <p className="text-xs text-[var(--text3)]">No edits have been made to this order yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {logs.map(log => (
                      <div key={log.id} className="bg-[var(--bg3)] rounded-lg px-4 py-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`text-xs font-semibold ${log.editorType === 'ADMIN' ? 'text-[var(--gold)]' : 'text-blue-400'}`}>
                            {log.editorType === 'ADMIN' ? '🛠️ Vendor' : '👤 Customer'} · {log.editedBy}
                          </span>
                          <span className="text-[0.65rem] text-[var(--text3)]">{formatDate(log.createdAt)}</span>
                        </div>
                        <ul className="list-disc list-inside space-y-0.5">
                          {log.changes.map((c, i) => <li key={i} className="text-xs text-[var(--text2)]">{c}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>

            <div className="flex justify-end gap-3">
              <button onClick={onClose} className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-[var(--text2)] text-sm hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all">Close</button>
              <a href={waUrl} target="_blank" rel="noreferrer"
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold hover:bg-[var(--gold-light)] transition-all">
                <MessageCircle size={15} /> Open in WhatsApp
              </a>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--border)]">
        <h4 className="text-[0.68rem] tracking-[0.2em] uppercase text-[var(--gold)]">{title}</h4>
        {action}
      </div>
      {children}
    </div>
  );
}
function DItem({ label, value, capitalize, span2 }: { label: string; value: string; capitalize?: boolean; span2?: boolean }) {
  return (
    <div className={span2 ? 'col-span-2' : ''}>
      <label className="text-xs text-[var(--text3)] block">{label}</label>
      <p className={`text-sm text-[var(--text)] mt-0.5 ${capitalize ? 'capitalize' : ''}`}>{value}</p>
    </div>
  );
}
