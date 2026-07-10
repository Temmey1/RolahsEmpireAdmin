'use client';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, X, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { locationsApi, formatPrice } from '@/lib/api';
import { Location } from '@/types';

export default function LocationsPage() {
  const { data: locations = [], isLoading } = useQuery<Location[]>({ queryKey: ['admin-locations'], queryFn: locationsApi.getAll });
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing]   = useState<Location | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this delivery zone?')) return;
    try {
      await locationsApi.delete(id);
      toast.success('Location deleted');
      qc.invalidateQueries({ queryKey: ['admin-locations'] });
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Delivery Zones</h1>
          <p className="text-[var(--text2)] text-sm mt-0.5">Set delivery fees for Nigerian locations</p>
        </div>
        <button onClick={() => { setEditing(null); setFormOpen(true); }}
          className="flex items-center gap-2 bg-[var(--gold)] text-black px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--gold-light)] transition-all hover:-translate-y-0.5">
          <Plus size={16} /> Add Location
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <div key={i} className="h-32 bg-[var(--surface)] rounded-xl animate-pulse border border-[var(--border)]" />)}</div>
      ) : locations.length === 0 ? (
        <div className="text-center py-20 text-[var(--text3)]">
          <MapPin size={40} className="mx-auto mb-3 opacity-20" />
          <p>No delivery zones yet. Add locations with delivery fees.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {locations.map(loc => (
            <div key={loc.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 hover:border-[var(--gold)] transition-all">
              <p className="font-semibold text-[var(--text)]">{loc.name}</p>
              {loc.landmark && <p className="text-xs text-[var(--text2)] mt-0.5">📍 {loc.landmark}</p>}
              <p className="text-xl font-bold text-[var(--gold)] my-3">{formatPrice(loc.fee)}</p>
              <div className="flex gap-2">
                <button onClick={() => { setEditing(loc); setFormOpen(true); }}
                  className="flex-1 flex items-center justify-center gap-1 text-xs border border-[var(--border)] py-1.5 rounded-lg text-[var(--text2)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all">
                  <Edit2 size={12} /> Edit
                </button>
                <button onClick={() => handleDelete(loc.id)}
                  className="flex-1 flex items-center justify-center gap-1 text-xs border border-[var(--border)] py-1.5 rounded-lg text-[var(--text2)] hover:border-red-400 hover:text-red-400 transition-all">
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {formOpen && <LocationFormModal location={editing} onClose={() => { setFormOpen(false); setEditing(null); }} />}
    </div>
  );
}

function LocationFormModal({ location, onClose }: { location: Location | null; onClose: () => void }) {
  const isEdit = !!location;
  const qc = useQueryClient();
  const [name, setName]         = useState(location?.name || '');
  const [landmark, setLandmark] = useState(location?.landmark || '');
  const [fee, setFee]           = useState(location?.fee?.toString() || '');
  const [saving, setSaving]     = useState(false);

  const submit = async () => {
    if (!name.trim()) return toast.error('Location name is required');
    if (!fee) return toast.error('Delivery fee is required');
    setSaving(true);
    try {
      const data = { name: name.trim(), landmark: landmark.trim(), fee: Number(fee) };
      if (isEdit) {
        await locationsApi.update(location!.id, data);
        toast.success('Location updated!');
      } else {
        await locationsApi.create(data);
        toast.success('Location added!');
      }
      qc.invalidateQueries({ queryKey: ['admin-locations'] });
      onClose();
    } catch { toast.error('Failed to save location'); }
    finally { setSaving(false); }
  };

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 z-[200] flex items-center justify-center p-4" onClick={onClose}>
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl w-full max-w-[420px]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
            <h2 className="text-lg font-semibold text-[var(--text)]">{isEdit ? 'Edit Location' : 'Add Delivery Zone'}</h2>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-[var(--bg3)] flex items-center justify-center text-[var(--text2)]"><X size={16} /></button>
          </div>
          <div className="p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-[var(--text2)]">Location Name (LGA or Area) *</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Ikeja, Lekki, Surulere" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-[var(--text2)]">Landmark / Description</label>
              <input value={landmark} onChange={e => setLandmark(e.target.value)} placeholder="e.g. Near Shoprite" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-[var(--text2)]">Delivery Fee (₦) *</label>
              <input type="number" value={fee} onChange={e => setFee(e.target.value)} placeholder="2500" />
            </div>
            <div className="flex justify-end gap-3 mt-2">
              <button onClick={onClose} className="px-5 py-2.5 rounded-lg border border-[var(--border)] text-[var(--text2)] text-sm hover:border-[var(--gold)] hover:text-[var(--gold)] transition-all">Cancel</button>
              <button onClick={submit} disabled={saving} className="px-6 py-2.5 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold hover:bg-[var(--gold-light)] transition-all disabled:opacity-50">{saving ? 'Saving...' : 'Save Zone'}</button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
