'use client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Package, ShoppingBag, Clock, DollarSign, TrendingUp } from 'lucide-react';
import { ordersApi, formatPrice, formatDate } from '@/lib/api';
import Link from 'next/link';

const card = (i: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay: i * 0.08 },
});

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'text-orange-400 bg-orange-400/10',
  CONFIRMED: 'text-green-400 bg-green-400/10',
  PROCESSING: 'text-blue-400 bg-blue-400/10',
  DELIVERED: 'text-emerald-400 bg-emerald-400/10',
  CANCELLED: 'text-red-400 bg-red-400/10',
};

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({ queryKey: ['stats'], queryFn: ordersApi.stats });
  const { data: orders = [], isLoading: ordersLoading } = useQuery({ queryKey: ['orders'], queryFn: () => ordersApi.getAll() });

  const statCards = [
    { label: 'Total Products', value: stats?.totalProducts ?? '—', icon: Package, color: 'text-blue-400' },
    { label: 'Total Orders', value: stats?.totalOrders ?? '—', icon: ShoppingBag, color: 'text-purple-400' },
    { label: 'Pending Orders', value: stats?.pendingOrders ?? '—', icon: Clock, color: 'text-orange-400' },
    { label: 'Total Revenue', value: stats ? formatPrice(stats.totalRevenue) : '—', icon: DollarSign, color: 'text-[var(--gold)]' },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">Dashboard</h1>
        <p className="text-[var(--text2)] text-sm mt-0.5">Welcome back to ROLAHS EMPIRE</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <motion.div key={s.label} {...card(i)}
            className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex items-center gap-4 hover:border-[var(--gold)] transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_24px_var(--gold-glow)]">
            <div className={`p-2.5 rounded-xl bg-[var(--bg3)] ${s.color}`}><s.icon size={20} /></div>
            <div>
              <p className="text-xl font-bold text-[var(--text)]">{statsLoading ? '...' : s.value}</p>
              <p className="text-xs text-[var(--text3)] mt-0.5">{s.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent Orders */}
      <motion.div {...card(4)} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-[var(--gold)]" />
            <h3 className="font-semibold text-[var(--text)]">Recent Orders</h3>
          </div>
          <Link href="/orders" className="text-xs text-[var(--gold)] hover:underline">View all →</Link>
        </div>

        {ordersLoading ? (
          <div className="p-6 flex flex-col gap-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-12 bg-[var(--bg3)] rounded-lg animate-pulse" />)}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-[var(--text3)]">
            <ShoppingBag size={40} className="mx-auto mb-3 opacity-20" />
            <p>No orders yet. Share your store link!</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {orders.slice(0, 6).map((o: any) => (
              <Link key={o.id} href={`/orders`}
                className="flex items-center gap-4 px-6 py-4 hover:bg-[var(--bg3)] transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--gold)]">{o.orderNumber}</p>
                  <p className="text-xs text-[var(--text2)] truncate">{o.customerName} · {o.customerPhone}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-[var(--text)]">{formatPrice(o.totalAmount)}</p>
                  <span className={`text-[0.65rem] font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[o.status] || 'text-[var(--text3)]'}`}>
                    {o.status}
                  </span>
                </div>
                <p className="text-xs text-[var(--text3)] hidden md:block w-32 text-right">{formatDate(o.createdAt)}</p>
              </Link>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
