'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Package, ShoppingBag, MapPin, Settings, LogOut, Menu, X, Sun, Moon } from 'lucide-react';
import { useAuthStore } from '@/store/auth';

const navItems = [
  { href: '/',          label: 'Dashboard',      icon: LayoutDashboard },
  { href: '/products',  label: 'Products',       icon: Package },
  { href: '/orders',    label: 'Orders',         icon: ShoppingBag },
  { href: '/locations', label: 'Delivery Zones', icon: MapPin },
  { href: '/settings',  label: 'Settings',       icon: Settings },
];

function SidebarContent({ pathname, user, theme, onTheme, onLogout, onClose }: {
  pathname: string; user: any; theme: string;
  onTheme: () => void; onLogout: () => void; onClose?: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-5 py-6 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="ROLAHS EMPIRE" className="w-8 h-8 rounded-md object-cover flex-shrink-0" />
          <div>
            <div className="font-bebas text-lg tracking-[0.12em] text-gold">ROLAHS</div>
            <div className="text-[0.5rem] tracking-[0.3em] text-theme-3 uppercase">Empire Admin</div>
          </div>
        </div>
        {onClose && <button onClick={onClose} className="text-theme-3 lg:hidden"><X size={18} /></button>}
      </div>
      <nav className="flex-1 py-4 flex flex-col gap-0.5 px-3">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all relative"
              style={{ backgroundColor: active ? 'rgba(201,168,76,0.1)' : 'transparent', color: active ? '#C9A84C' : 'var(--text2)' }}
              onClick={onClose}
            >
              {active && <div className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full" style={{ backgroundColor: '#C9A84C' }} />}
              <Icon size={17} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 flex flex-col gap-3" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2 px-1">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-gold text-xs font-bold"
            style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.3)' }}>
            {user?.name?.[0] || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-theme truncate">{user?.name || 'Admin'}</p>
            <p className="text-[0.65rem] text-theme-3 truncate">{user?.email}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onTheme} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs text-theme-2 transition-all" style={{ border: '1px solid var(--border)' }}>
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button onClick={onLogout} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs text-theme-2 hover:text-red-400 transition-all" style={{ border: '1px solid var(--border)' }}>
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router   = useRouter();
  const { user, logout, isAuthenticated } = useAuthStore();
  const [sidebarOpen, setSidebar] = useState(false);
  const [theme, setTheme]         = useState<'dark'|'light'>('dark');

  useEffect(() => { if (!isAuthenticated()) router.push('/login'); }, []);
  useEffect(() => {
    const saved = (localStorage.getItem('rolahsAdminTheme') as 'dark'|'light') || 'dark';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('rolahsAdminTheme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  const handleLogout = () => { logout(); router.push('/login'); };
  if (!isAuthenticated()) return null;

  return (
    <div className="flex min-h-screen bg-theme">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden" style={{ background: 'rgba(0,0,0,0.6)' }}
            onClick={() => setSidebar(false)} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
            transition={{ type: 'spring', damping: 25, stiffness: 250 }}
            className="fixed top-0 left-0 bottom-0 z-50 w-60 flex flex-col lg:hidden"
            style={{ backgroundColor: 'var(--surface)', borderRight: '1px solid var(--border)' }}>
            <SidebarContent pathname={pathname} user={user} theme={theme} onTheme={toggleTheme} onLogout={handleLogout} onClose={() => setSidebar(false)} />
          </motion.aside>
        )}
      </AnimatePresence>
      <aside className="hidden lg:flex flex-col w-60 flex-shrink-0"
        style={{ backgroundColor: 'var(--surface)', borderRight: '1px solid var(--border)' }}>
        <SidebarContent pathname={pathname} user={user} theme={theme} onTheme={toggleTheme} onLogout={handleLogout} />
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[60px] flex items-center px-6 gap-4 sticky top-0 z-30"
          style={{ backgroundColor: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
          <button onClick={() => setSidebar(true)} className="lg:hidden text-theme-2"><Menu size={20} /></button>
          <span className="text-sm font-semibold text-theme flex-1 capitalize">
            {navItems.find(n => n.href === pathname)?.label || 'Dashboard'}
          </span>
          <span className="text-xs text-gold px-3 py-1 rounded-full"
            style={{ border: '1px solid var(--border)', background: 'rgba(201,168,76,0.08)' }}>Admin</span>
        </header>
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
