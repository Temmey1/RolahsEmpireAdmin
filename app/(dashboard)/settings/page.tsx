'use client';
import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { settingsApi } from '@/lib/api';

export default function SettingsPage() {
  const { data: settings, isLoading } = useQuery({ queryKey: ['settings'], queryFn: settingsApi.getAll });
  const qc = useQueryClient();

  const [storeName, setStoreName]   = useState('');
  const [whatsapp, setWhatsapp]     = useState('');
  const [tagline, setTagline]       = useState('');
  const [saving, setSaving]         = useState(false);
  const [uploading, setUploading]   = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settings) {
      setStoreName(settings.storeName || 'ROLAHS EMPIRE');
      setWhatsapp(settings.whatsappNumber || '');
      setTagline(settings.tagline || '');
    }
  }, [settings]);

  const saveSettings = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('storeName', storeName);
      fd.append('whatsappNumber', whatsapp);
      fd.append('tagline', tagline);
      fd.append('keepHeroImages', 'true');
      await settingsApi.update(fd);
      toast.success('Settings saved!');
      qc.invalidateQueries({ queryKey: ['settings'] });
    } catch { toast.error('Failed to save settings'); }
    finally { setSaving(false); }
  };

  const uploadHero = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('keepHeroImages', 'true');
      Array.from(files).forEach(f => fd.append('heroImages', f));
      await settingsApi.update(fd);
      toast.success(`${files.length} image(s) uploaded!`);
      qc.invalidateQueries({ queryKey: ['settings'] });
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const removeHero = async (url: string) => {
    try {
      await settingsApi.removeHeroImage(url);
      toast.success('Image removed');
      qc.invalidateQueries({ queryKey: ['settings'] });
    } catch { toast.error('Failed to remove image'); }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[640px]">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">Settings</h1>
        <p className="text-[var(--text2)] text-sm mt-0.5">Configure your store</p>
      </div>

      {/* Store Info */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6">
        <h3 className="font-semibold text-[var(--text)] mb-1">Store Information</h3>
        <p className="text-[var(--text2)] text-sm mb-5">Update your store name and contact details</p>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-[var(--text2)]">Store Name</label>
            <input value={storeName} onChange={e => setStoreName(e.target.value)} placeholder="ROLAHS EMPIRE" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-[var(--text2)]">WhatsApp Number (with country code, no +)</label>
            <input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="2348012345678" />
            <p className="text-xs text-[var(--text3)]">All orders will be sent to this number</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-[var(--text2)]">Store Tagline</label>
            <input value={tagline} onChange={e => setTagline(e.target.value)} placeholder="Premium Men's Collection" />
          </div>
          <button onClick={saveSettings} disabled={saving}
            className="w-fit bg-[var(--gold)] text-black px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--gold-light)] transition-all disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Hero Images */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6">
        <h3 className="font-semibold text-[var(--text)] mb-1">Hero Banner Images</h3>
        <p className="text-[var(--text2)] text-sm mb-5">Upload images for the landing page hero section</p>

        {settings?.heroImages?.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-4">
            {settings.heroImages.map((url: string) => (
              <div key={url} className="relative w-40 h-24 rounded-lg overflow-hidden border border-[var(--border)] group">
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button onClick={() => removeHero(url)}
                  className="absolute top-1 right-1 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-[var(--border)] rounded-xl p-8 text-center cursor-pointer hover:border-[var(--gold)] hover:bg-[var(--gold-glow)] transition-all">
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={e => uploadHero(e.target.files)} />
          {uploading ? (
            <p className="text-sm text-[var(--text2)]">Uploading...</p>
          ) : (
            <>
              <ImageIcon size={28} className="mx-auto mb-2 text-[var(--text3)]" />
              <p className="text-sm text-[var(--text2)]">Click to upload hero images</p>
              <p className="text-xs text-[var(--text3)] mt-1">Recommended: 1920×1080 or wider</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
