'use client';
import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { productsApi, formatPrice } from '@/lib/api';
import { Product } from '@/types';
import ProductFormModal from '@/components/products/ProductFormModal';
import { categoryEmoji } from '@/lib/categoryEmoji';

const CATEGORY_OPTS = ['clothes', 'sneakers', 'shoes', 'slides', 'watches', 'belts', 'caps', 'accessories'];

export default function ProductsPage() {
  const { data: products = [], isLoading } = useQuery<Product[]>({ queryKey: ['admin-products'], queryFn: productsApi.getAll });
  const qc = useQueryClient();

  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing]   = useState<Product | null>(null);

  const filtered = useMemo(() => {
    let list = [...products];
    if (search) list = list.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
    if (category) list = list.filter(p => p.category === category);
    return list;
  }, [products, search, category]);

  const openNew = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (p: Product) => { setEditing(p); setFormOpen(true); };
  const closeForm = () => { setFormOpen(false); setEditing(null); };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this product? This cannot be undone.')) return;
    try {
      await productsApi.delete(id);
      toast.success('Product deleted');
      qc.invalidateQueries({ queryKey: ['admin-products'] });
    } catch { toast.error('Failed to delete product'); }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Products</h1>
          <p className="text-[var(--text2)] text-sm mt-0.5">Manage your store inventory</p>
        </div>
        <button onClick={openNew}
          className="flex items-center gap-2 bg-[var(--gold)] text-black px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--gold-light)] transition-all hover:-translate-y-0.5">
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text3)]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..." className="pl-9" />
        </div>
        <select value={category} onChange={e => setCategory(e.target.value)} className="w-auto">
          <option value="">All Categories</option>
          {CATEGORY_OPTS.map(c => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[var(--bg2)] border-b border-[var(--border)]">
              {['Image', 'Name', 'Category', 'Price', 'Stock', 'Status', 'Actions'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-[0.7rem] tracking-[0.1em] uppercase text-[var(--text3)] font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-[var(--border)]"><td colSpan={7} className="px-4 py-4"><div className="h-8 bg-[var(--bg3)] rounded animate-pulse" /></td></tr>
              ))
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-16 text-[var(--text3)]">No products found. Add your first product!</td></tr>
            ) : (
              filtered.map(p => (
                <tr key={p.id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--bg3)] transition-colors">
                  <td className="px-4 py-3">
                    {p.images?.[0]
                      ? <img src={p.images[0]} alt={p.name} className="w-12 h-12 rounded-lg object-cover" />
                      : <div className="w-12 h-12 rounded-lg bg-[var(--bg3)] flex items-center justify-center text-xl">{categoryEmoji(p.category)}</div>}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[var(--text)]">{p.name}</td>
                  <td className="px-4 py-3 capitalize text-[var(--text2)]">{p.category}</td>
                  <td className="px-4 py-3 text-[var(--text)]">{formatPrice(p.price)}</td>
                  <td className="px-4 py-3 text-[var(--text2)]">{p.stock}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${p.active ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'}`}>
                      {p.active ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 rounded-md border border-[var(--border)] text-[var(--text2)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-md border border-[var(--border)] text-[var(--text2)] hover:border-red-400 hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {formOpen && <ProductFormModal product={editing} onClose={closeForm} />}
    </div>
  );
}
