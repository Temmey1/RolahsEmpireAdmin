'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { formatPrice, settingsApi } from '@/lib/api';
import { Order } from '@/types';
import { buildWhatsAppText } from '@/lib/whatsapp';

export default function OrderDetailModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: settingsApi.getAll });
  const waNum = settings?.whatsappNumber || '2348000000000';
  const waText = buildWhatsAppText(order);
  const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(waText)}`;

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-4" onClick={onClose}>
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl w-full max-w-[600px] max-h-[90vh] overflow-y-auto">

          <div className="sticky top-0 bg-[var(--surface)] flex items-center justify-between px-6 py-4 border-b border-[var(--border)] z-10">
            <h2 className="text-lg font-semibold text-[var(--text)]">Order {order.orderNumber}</h2>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-[var(--bg3)] flex items-center justify-center text-[var(--text2)] hover:text-[var(--text)]"><X size={16} /></button>
          </div>

          <div className="p-6 flex flex-col gap-6">
            <Section title="Customer Info">
              <div className="grid grid-cols-2 gap-3">
                <DItem label="Name" value={order.customerName} />
                <DItem label="Phone" value={order.customerPhone} />
                <DItem label="Email" value={order.customerEmail || '—'} />
                <DItem label="Delivery Type" value={order.deliveryType} capitalize />
                {order.customerAddress && <DItem label="Address" value={order.customerAddress} span2 />}
              </div>
            </Section>

            <Section title="Order Items">
              {order.items.map(item => (
                <div key={item.id} className="flex justify-between text-sm py-2 border-b border-[var(--border)] last:border-0">
                  <div>
                    <p className="text-[var(--text)]">{item.name}</p>
                    {(item.size || item.color) && (
                      <p className="text-xs text-[var(--text3)]">{[item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`].filter(Boolean).join(' · ')}</p>
                    )}
                  </div>
                  <span className="font-semibold text-[var(--text)]">{item.qty} × {formatPrice(item.price)} = {formatPrice(item.price * item.qty)}</span>
                </div>
              ))}
            </Section>

            <Section title="Invoice">
              <div className="flex justify-between text-sm py-1"><span className="text-[var(--text2)]">Subtotal</span><span className="text-[var(--text)]">{formatPrice(order.totalAmount - order.locationFee)}</span></div>
              {order.locationFee > 0 && <div className="flex justify-between text-sm py-1"><span className="text-[var(--text2)]">Delivery ({order.locationName})</span><span className="text-[var(--text)]">{formatPrice(order.locationFee)}</span></div>}
              <div className="flex justify-between pt-2 border-t border-[var(--border)] font-bold"><span className="text-[var(--text)]">TOTAL</span><span className="text-[var(--gold)]">{formatPrice(order.totalAmount)}</span></div>
            </Section>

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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-[0.68rem] tracking-[0.2em] uppercase text-[var(--gold)] mb-3 pb-2 border-b border-[var(--border)]">{title}</h4>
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
