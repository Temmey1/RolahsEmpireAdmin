'use client';
import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, X, MapPin, ChevronDown, List, LayoutGrid, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { locationsApi, formatPrice } from '@/lib/api';
import { Location } from '@/types';
import { NIGERIA_LOCATIONS } from '@/lib/nigeriaLocations';

type ViewMode = 'grid' | 'table';

export default function LocationsPage() {
  const { data: locations = [], isLoading } = useQuery<Location[]>({
    queryKey: ['admin-locations'],
    queryFn: locationsApi.getAll,
  });
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing]   = useState<Location | null>(null);
  const [view, setView]         = useState<ViewMode>('grid');
  const [search, setSearch]     = useState('');

  const filtered = useMemo(() => {
    if (!search) return locations;
    const q = search.toLowerCase();
    return locations.filter(l =>
      l.name.toLowerCase().includes(q) ||
      l.state?.toLowerCase().includes(q) ||
      (l as any).lga?.toLowerCase().includes(q)
    );
  }, [locations, search]);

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
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>Delivery Zones</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text2)' }}>
            Manage delivery fees for Nigerian states, LGAs, and areas
          </p>
        </div>
        <button
          onClick={() => { setEditing(null); setFormOpen(true); }}
          className="flex items-center gap-2 text-black px-4 py-2.5 rounded-lg text-sm font-semibold transition-all hover:-translate-y-0.5"
          style={{ backgroundColor: 'var(--gold)' }}
        >
          <Plus size={16} /> Add Location
        </button>
      </div>

      {/* Search + view toggle */}
      <div className="flex gap-3 items-center flex-wrap">
        <div className="relative flex-1" style={{ minWidth: '200px', maxWidth: '320px' }}>
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text3)' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search locations..."
            style={{ paddingLeft: '2.2rem' }}
          />
        </div>
        <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)' }}>
          {(['grid', 'table'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className="px-3 py-2 transition-colors"
              style={{ backgroundColor: view === v ? 'var(--gold)' : 'transparent', color: view === v ? '#000' : 'var(--text2)' }}
            >
              {v === 'grid' ? <LayoutGrid size={15} /> : <List size={15} />}
            </button>
          ))}
        </div>
        <span className="text-sm" style={{ color: 'var(--text3)' }}>{filtered.length} zone{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 rounded-xl animate-pulse" style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }} />
          ))}
        </div>
      ) : filtered.length === 0 && !search ? (
        <div className="text-center py-20" style={{ color: 'var(--text3)' }}>
          <MapPin size={40} className="mx-auto mb-3 opacity-20" />
          <p className="mb-1">No delivery zones yet.</p>
          <p className="text-sm">Add your first location to enable delivery fee calculations at checkout.</p>
        </div>
      ) : view === 'table' ? (
        /* Table view */
        <div className="rounded-xl overflow-hidden overflow-x-auto" style={{ border: '1px solid var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: 'var(--bg2)', borderBottom: '1px solid var(--border)' }}>
                {['Area / Name', 'State', 'LGA', 'Landmark', 'Delivery Fee', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-medium" style={{ fontSize: '0.7rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text3)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(loc => (
                <tr key={loc.id} className="transition-colors" style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => (e.currentTarget as any).style.backgroundColor = 'var(--bg3)'}
                  onMouseLeave={e => (e.currentTarget as any).style.backgroundColor = 'transparent'}
                >
                  <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text)' }}>{loc.name}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text2)' }}>{loc.state || '—'}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text2)' }}>{(loc as any).lga || '—'}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text3)' }}>{loc.landmark || '—'}</td>
                  <td className="px-4 py-3 font-bold" style={{ color: 'var(--gold)' }}>{formatPrice(loc.fee)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => { setEditing(loc); setFormOpen(true); }}
                        className="p-1.5 rounded-md transition-colors" style={{ border: '1px solid var(--border)', color: 'var(--text2)' }}>
                        <Edit2 size={13} />
                      </button>
                      <button onClick={() => handleDelete(loc.id)}
                        className="p-1.5 rounded-md transition-colors hover:text-red-400" style={{ border: '1px solid var(--border)', color: 'var(--text2)' }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Grid view */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(loc => (
            <div key={loc.id} className="rounded-xl p-5 transition-all hover:-translate-y-0.5"
              style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
              onMouseEnter={e => (e.currentTarget as any).style.borderColor = 'var(--gold)'}
              onMouseLeave={e => (e.currentTarget as any).style.borderColor = 'var(--border)'}
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{loc.name}</p>
              </div>
              {loc.state && <p className="text-xs mb-0.5" style={{ color: 'var(--text3)' }}>{(loc as any).lga ? `${(loc as any).lga}, ` : ''}{loc.state}</p>}
              {loc.landmark && <p className="text-xs mb-2" style={{ color: 'var(--text2)' }}>📍 {loc.landmark}</p>}
              <p className="text-xl font-bold my-3" style={{ color: 'var(--gold)' }}>{formatPrice(loc.fee)}</p>
              <div className="flex gap-2">
                <button onClick={() => { setEditing(loc); setFormOpen(true); }}
                  className="flex-1 flex items-center justify-center gap-1 text-xs py-1.5 rounded-lg transition-all" style={{ border: '1px solid var(--border)', color: 'var(--text2)' }}>
                  <Edit2 size={12} /> Edit
                </button>
                <button onClick={() => handleDelete(loc.id)}
                  className="flex-1 flex items-center justify-center gap-1 text-xs py-1.5 rounded-lg transition-all hover:text-red-400" style={{ border: '1px solid var(--border)', color: 'var(--text2)' }}>
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <LocationFormModal
          location={editing}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function LocationFormModal({ location, onClose }: { location: Location | null; onClose: () => void }) {
  const isEdit = !!location;
  const qc = useQueryClient();

  const [name, setName]         = useState(location?.name || '');
  const [landmark, setLandmark] = useState(location?.landmark || '');
  const [fee, setFee]           = useState(location?.fee?.toString() || '');
  const [state, setState]       = useState(location?.state || '');
  const [lga, setLga]           = useState((location as any)?.lga || '');
  const [saving, setSaving]     = useState(false);
  const [usePreset, setUsePreset] = useState(!isEdit);

  // Preset pickers
  const [presetState, setPresetState] = useState('');
  const [presetLga, setPresetLga]     = useState('');
  const [presetArea, setPresetArea]   = useState('');

  const presetLgas  = NIGERIA_LOCATIONS.find(s => s.state === presetState)?.lgas || [];
  const presetAreas = presetLgas.find(l => l.name === presetLga)?.areas || [];

  const handlePresetArea = (areaName: string) => {
    setPresetArea(areaName);
    const found = presetAreas.find(a => a.area === areaName);
    if (found) {
      setName(areaName);
      setState(presetState);
      setLga(presetLga);
      setFee(found.defaultFee.toString());
    }
  };

  const submit = async () => {
    if (!name.trim()) return toast.error('Location name is required');
    if (!fee)         return toast.error('Delivery fee is required');
    setSaving(true);
    try {
      const data = { name: name.trim(), landmark: landmark.trim(), state, lga, fee: Number(fee) };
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
    finally  { setSaving(false); }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.7)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
              {isEdit ? 'Edit Location' : 'Add Delivery Zone'}
            </h2>
            <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--bg3)', color: 'var(--text2)' }}>
              <X size={16} />
            </button>
          </div>

          <div className="p-6 flex flex-col gap-4">
            {/* Preset toggle */}
            {!isEdit && (
              <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                <button onClick={() => setUsePreset(true)}
                  className="flex-1 py-2.5 text-sm font-medium transition-colors"
                  style={{ backgroundColor: usePreset ? 'var(--gold)' : 'transparent', color: usePreset ? '#000' : 'var(--text2)' }}>
                  📍 Pick from Nigeria List
                </button>
                <button onClick={() => setUsePreset(false)}
                  className="flex-1 py-2.5 text-sm font-medium transition-colors"
                  style={{ backgroundColor: !usePreset ? 'var(--gold)' : 'transparent', color: !usePreset ? '#000' : 'var(--text2)' }}>
                  ✏️ Enter Manually
                </button>
              </div>
            )}

            {/* Preset picker */}
            {usePreset && !isEdit && (
              <div className="flex flex-col gap-3 rounded-xl p-4" style={{ backgroundColor: 'var(--bg2)' }}>
                <p className="text-xs font-medium" style={{ color: 'var(--text2)' }}>Select from Nigeria locations</p>
                <div className="relative">
                  <select value={presetState} onChange={e => { setPresetState(e.target.value); setPresetLga(''); setPresetArea(''); }} style={{ paddingRight: '2.5rem' }}>
                    <option value="">Select State</option>
                    {NIGERIA_LOCATIONS.map(s => <option key={s.state} value={s.state}>{s.state}</option>)}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text3)' }} />
                </div>
                <div className="relative">
                  <select value={presetLga} onChange={e => { setPresetLga(e.target.value); setPresetArea(''); }} disabled={!presetState} style={{ paddingRight: '2.5rem', opacity: !presetState ? 0.5 : 1 }}>
                    <option value="">Select LGA</option>
                    {presetLgas.map(l => <option key={l.name} value={l.name}>{l.name}</option>)}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text3)' }} />
                </div>
                <div className="relative">
                  <select value={presetArea} onChange={e => handlePresetArea(e.target.value)} disabled={!presetLga} style={{ paddingRight: '2.5rem', opacity: !presetLga ? 0.5 : 1 }}>
                    <option value="">Select Area</option>
                    {presetAreas.map(a => <option key={a.area} value={a.area}>{a.area} — ₦{a.defaultFee.toLocaleString()}</option>)}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text3)' }} />
                </div>
              </div>
            )}

            {/* Manual fields — always shown, pre-filled by preset */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs" style={{ color: 'var(--text2)' }}>Area / Location Name *</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Lekki Phase 1, Surulere, Kano City" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs" style={{ color: 'var(--text2)' }}>State</label>
                <input value={state} onChange={e => setState(e.target.value)} placeholder="Lagos" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs" style={{ color: 'var(--text2)' }}>LGA</label>
                <input value={lga} onChange={e => setLga(e.target.value)} placeholder="Eti-Osa" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs" style={{ color: 'var(--text2)' }}>Landmark (optional)</label>
              <input value={landmark} onChange={e => setLandmark(e.target.value)} placeholder="e.g. Near Shoprite, After Chevron" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs" style={{ color: 'var(--text2)' }}>Delivery Fee (₦) *</label>
              <input type="number" value={fee} onChange={e => setFee(e.target.value)} placeholder="2500" min="0" />
            </div>

            <div className="flex justify-end gap-3 mt-1">
              <button onClick={onClose} className="px-5 py-2.5 rounded-lg text-sm transition-all" style={{ border: '1px solid var(--border)', color: 'var(--text2)' }}>
                Cancel
              </button>
              <button onClick={submit} disabled={saving}
                className="px-6 py-2.5 rounded-lg text-black text-sm font-semibold transition-all disabled:opacity-50"
                style={{ backgroundColor: 'var(--gold)' }}>
                {saving ? 'Saving...' : 'Save Zone'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
