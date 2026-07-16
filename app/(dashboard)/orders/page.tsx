'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, ShoppingBag, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { ordersApi, formatPrice, formatDate, publicOrderUrl } from '@/lib/api';
import { Order } from '@/types';
import OrderDetailModal from '@/components/orders/OrderDetailModal';

const STATUS_OPTS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'DELIVERED', 'CANCELLED'];
const STATUS_COLOR: Record<string, string> = {
  PENDING: 'text-orange-400 bg-orange-400/10',
  CONFIRMED: 'text-green-400 bg-green-400/10',
  PROCESSING: 'text-blue-400 bg-blue-400/10',
  DELIVERED: 'text-emerald-400 bg-emerald-400/10',
  CANCELLED: 'text-red-400 bg-red-400/10',
};

export default function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ['orders', statusFilter],
    queryFn: () => ordersApi.getAll(statusFilter || undefined),
  });
  const qc = useQueryClient();
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  const updateStatus = async (id: string, status: string) => {
    try {
      await ordersApi.update(id, { status });
      toast.success(`Order marked as ${status.toLowerCase()}`);
      qc.invalidateQueries({ queryKey: ['orders'] });
    } catch { toast.error('Failed to update order'); }
  };

  const toggleItem = async (order: Order, itemId: string) => {
    const checked = order.checkedItems || [];
    const next = checked.includes(itemId) ? checked.filter(k => k !== itemId) : [...checked, itemId];
    try {
      await ordersApi.update(order.id, { checkedItems: next });
      qc.invalidateQueries({ queryKey: ['orders'] });
    } catch { toast.error('Failed to update checklist'); }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Orders</h1>
          <p className="text-[var(--text2)] text-sm mt-0.5">Manage customer orders</p>
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-auto">
          <option value="">All Status</option>
          {STATUS_OPTS.map(s => <option key={s} value={s}>{s[0] + s.slice(1).toLowerCase()}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">{[...Array(4)].map((_, i) => <div key={i} className="h-40 bg-[var(--surface)] rounded-xl animate-pulse border border-[var(--border)]" />)}</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 text-[var(--text3)]">
          <ShoppingBag size={40} className="mx-auto mb-3 opacity-20" />
          <p>No orders yet. Share your store link to get orders!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {orders.map(order => (
            <div key={order.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 hover:border-[var(--gold)] transition-all">
              {/* Header */}
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div>
                  <span className="font-bold text-[var(--gold)] text-sm">{order.orderNumber}</span>
                  <span className="text-xs text-[var(--text3)] ml-3">{formatDate(order.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <select value={order.status} onChange={e => updateStatus(order.id, e.target.value)}
                    className="w-auto text-xs py-1.5">
                    {STATUS_OPTS.map(s => <option key={s} value={s}>{s[0] + s.slice(1).toLowerCase()}</option>)}
                  </select>
                  <span className={`text-[0.65rem] font-semibold px-2 py-1 rounded-full ${STATUS_COLOR[order.status]}`}>{order.status}</span>
                  {order.publicToken && (
                    <a href={publicOrderUrl(order.publicToken)} target="_blank" rel="noreferrer"
                      className="flex items-center gap-1 text-xs border border-[var(--border)] px-2.5 py-1.5 rounded-lg text-[var(--text2)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all"
                      title="Open public order page">
                      <ExternalLink size={13} />
                    </a>
                  )}
                  <button onClick={() => setDetailOrder(order)} className="flex items-center gap-1 text-xs border border-[var(--border)] px-3 py-1.5 rounded-lg text-[var(--text2)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all">
                    <Eye size={13} /> View
                  </button>
                </div>
              </div>

              {/* Customer info */}
              <div className="grid grid-cols-3 gap-3 mb-4 text-sm">
                <div><label className="text-[0.65rem] uppercase tracking-wide text-[var(--text3)]">Customer</label><p className="text-[var(--text)]">{order.customerName}</p></div>
                <div><label className="text-[0.65rem] uppercase tracking-wide text-[var(--text3)]">Phone</label><p className="text-[var(--text)]">{order.customerPhone}</p></div>
                <div><label className="text-[0.65rem] uppercase tracking-wide text-[var(--text3)]">Type</label><p className="text-[var(--text)] capitalize">{order.deliveryType}</p></div>
              </div>

              {/* Checklist */}
              <div className="mb-4">
                <p className="text-[0.65rem] uppercase tracking-wide text-[var(--text3)] mb-2">Item Checklist (mark as sorted)</p>
                <div className="flex flex-wrap gap-2">
                  {order.items.map(item => {
                    const checked = (order.checkedItems || []).includes(item.id);
                    return (
                      <button key={item.id} onClick={() => toggleItem(order, item.id)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all ${checked ? 'bg-green-400/10 text-green-400' : 'bg-[var(--bg3)] text-[var(--text2)]'}`}>
                        <span className={`w-4 h-4 rounded border flex items-center justify-center ${checked ? 'bg-green-400 border-green-400' : 'border-[var(--border)]'}`}>
                          {checked && <span className="text-black text-[10px]">✓</span>}
                        </span>
                        {item.name} ×{item.qty}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                <span className="text-xs text-[var(--text3)]">
                  {order.locationName && `📍 ${order.locationName} · Delivery: ${formatPrice(order.locationFee)}`}
                </span>
                <span className="font-bold text-[var(--gold)]">Total: {formatPrice(order.totalAmount)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {detailOrder && <OrderDetailModal order={detailOrder} onClose={() => setDetailOrder(null)} />}
    </div>
  );
}
