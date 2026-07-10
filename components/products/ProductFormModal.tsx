'use client';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { productsApi } from '@/lib/api';
import { Product } from '@/types';

const CATEGORY_OPTS = ['clothes', 'sneakers', 'shoes', 'slides', 'watches', 'belts', 'caps', 'accessories'];

export default function ProductFormModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const isEdit = !!product;
  const qc = useQueryClient();

  const [name, setName]         = useState(product?.name || '');
  const [category, setCategory] = useState(product?.category || '');
  const [price, setPrice]       = useState(product?.price?.toString() || '');
  const [stock, setStock]       = useState(product?.stock?.toString() || '');
  const [desc, setDesc]         = useState(product?.description || '');
  const [sizes, setSizes]       = useState((product?.sizes || []).join(', '));
  const [colors, setColors]     = useState((product?.colors || []).join(', '));
  const [active, setActive]     = useState(product?.active !== false);
  const [featured, setFeatured] = useState(product?.featured || false);
  const [existingImages, setExistingImages] = useState<string[]>(product?.images || []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [saving, setSaving]     = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);

  const newPreviews = newFiles.map(f => URL.createObjectURL(f));

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files);
    const total = existingImages.length + newFiles.length + arr.length;
    if (total > 8) { toast.error('Maximum 8 images allowed'); return; }
    setNewFiles(prev => [...prev, ...arr]);
  };

  const removeExisting = (url: string) => setExistingImages(prev => prev.filter(i => i !== url));
  const removeNew = (idx: number) => setNewFiles(prev => prev.filter((_, i) => i !== idx));

  const submit = async () => {
    if (!name.trim()) return toast.error('Product name is required');
    if (!category) return toast.error('Category is required');
    if (!price) return toast.error('Price is required');

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('category', category);
      fd.append('price', price);
      fd.append('stock', stock || '0');
      fd.append('description', desc.trim());
      fd.append('active', String(active));
      fd.append('featured', String(featured));
      fd.append('sizes', JSON.stringify(sizes.split(',').map(s => s.trim()).filter(Boolean)));
      fd.append('colors', JSON.stringify(colors.split(',').map(c => c.trim()).filter(Boolean)));
      if (isEdit) fd.append('keepImages', JSON.stringify(existingImages));
      newFiles.forEach(f => fd.append('images', f));

      if (isEdit) {
        await productsApi.update(product!.id, fd);
        toast.success('Product updated!');
      } else {
        await productsApi.create(fd);
        toast.success('Product added!');
      }
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      onClose();
    } catch {
      toast.error('Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-4" onClick={onClose}>
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl w-full max-w-[700px] max-h-[92vh] overflow-y-auto">

          <div className="sticky top-0 bg-[var(--surface)] flex items-center justify-between px-6 py-4 border-b border-[var(--border)] z-10">
            <h2 className="text-lg font-semibold text-[var(--text)]">{isEdit ? 'Edit Product' : 'Add Product'}</h2>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-[var(--bg3)] flex items-center justify-center text-[var(--text2)] hover:text-[var(--text)]">
              <X size={16} />
            </button>
          </div>

          <div className="p-6 grid grid-cols-2 gap-4">
            <Field label="Product Name *" className="col-span-2">
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Classic White Polo" />
            </Field>

            <Field label="Category *">
              <select value={category} onChange={e => setCategory(e.target.value)}>
                <option value="">Select category</option>
                {CATEGORY_OPTS.map(c => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
              </select>
            </Field>

            <Field label="Price (₦) *">
              <input type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="15000" />
            </Field>

            <Field label="Stock Quantity">
              <input type="number" value={stock} onChange={e => setStock(e.target.value)} placeholder="10" />
            </Field>

            <Field label="Status">
              <div className="flex items-center gap-2 h-[42px]">
                <button type="button" onClick={() => setActive(v => !v)}
                  className={`relative w-10 h-6 rounded-full transition-colors ${active ? 'bg-[var(--gold)]' : 'bg-[var(--bg3)] border border-[var(--border)]'}`}>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${active ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                </button>
                <span className="text-sm text-[var(--text2)]">{active ? 'Active' : 'Hidden'}</span>
              </div>
            </Field>

            <Field label="Description" className="col-span-2">
              <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} className="resize-none" placeholder="Product description..." />
            </Field>

            <Field label="Sizes (comma-separated)" className="col-span-2">
              <input value={sizes} onChange={e => setSizes(e.target.value)} placeholder="S, M, L, XL, XXL" />
            </Field>

            <Field label="Colors (comma-separated)" className="col-span-2">
              <input value={colors} onChange={e => setColors(e.target.value)} placeholder="Black, White, Navy" />
            </Field>

            <Field label="Featured Product" className="col-span-2">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setFeatured(v => !v)}
                  className={`relative w-10 h-6 rounded-full transition-colors ${featured ? 'bg-[var(--gold)]' : 'bg-[var(--bg3)] border border-[var(--border)]'}`}>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${featured ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                </button>
                <span className="text-sm text-[var(--text2)]">Show on homepage featured section</span>
              </div>
            </Field>

            <Field label={`Product Images (${existingImages.length + newFiles.length}/8)`} className="col-span-2">
              <div onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[var(--border)] rounded-xl p-6 text-center cursor-pointer hover:border-[var(--gold)] hover:bg-[var(--gold-glow)] transition-all">
                <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={e => handleFiles(e.target.files)} />
                <Upload size={24} className="mx-auto mb-2 text-[var(--text3)]" />
                <p className="text-sm text-[var(--text2)]">Click to upload images</p>
              </div>

              {(existingImages.length > 0 || newFiles.length > 0) && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {existingImages.map(url => (
                    <div key={url} className="relative w-[70px] h-[70px] rounded-lg overflow-hidden border border-[var(--border)] group">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <button onClick={() => removeExisting(url)}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Trash2 size={16} className="text-white" />
                      </button>
                    </div>
                  ))}
                  {newPreviews.map((url, i) => (
                    <div key={url} className="relative w-[70px] h-[70px] rounded-lg overflow-hidden border-2 border-[var(--gold)]/40 group">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <button onClick={() => removeNew(i)}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Trash2 size={16} className="text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Field>
          </div>

          <div className="flex justify-end gap-3 px-6 pb-6">
            <button onClick={onClose} className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-[var(--text2)] text-sm hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all">Cancel</button>
            <button onClick={submit} disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold hover:bg-[var(--gold-light)] transition-all disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className || ''}`}>
      <label className="text-xs text-[var(--text2)]">{label}</label>
      {children}
    </div>
  );
}
