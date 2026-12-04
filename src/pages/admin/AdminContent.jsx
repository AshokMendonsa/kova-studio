import React, { useState } from 'react';
import { Check, Image as ImageIcon } from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { SafeImage } from '../../components/SafeImage';

export function AdminContent() {
  const banners = useStoreData((s) => s.banners) || [];
  const updateBanner = useStoreData((s) => s.updateBanner);

  const hero = banners.find((b) => b.slot === 'hero') || {};
  const announcement = banners.find((b) => b.slot === 'announcement') || {};

  const [heroForm, setHeroForm] = useState(hero);
  const [annForm, setAnnForm] = useState(announcement);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    if (hero.id) updateBanner(hero.id, heroForm);
    if (announcement.id) updateBanner(announcement.id, annForm);
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E0] pb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
          Editorial Merchandising
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold">
          Banners &amp; Homepage Content
        </h1>
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Announcement Strip */}
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Top Studio Announcement Strip</h2>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(annForm.is_active)}
                onChange={(e) =>
                  setAnnForm({ ...annForm, is_active: e.target.checked })
                }
              />
              <span className="font-mono uppercase text-[11px]">Enabled</span>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              value={annForm.title || ''}
              onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
              placeholder="Announcement text"
              className="sm:col-span-2 px-3 py-2 border border-[#E5E5E0]"
            />
            <input
              value={annForm.cta_link || ''}
              onChange={(e) => setAnnForm({ ...annForm, cta_link: e.target.value })}
              placeholder="/shop"
              className="px-3 py-2 font-mono border border-[#E5E5E0]"
            />
          </div>
        </section>

        {/* Primary Hero Banner */}
        <section className="bg-white border border-[#E5E5E0] p-6 space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <ImageIcon className="w-4 h-4" /> Primary Homepage Hero
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Eyebrow Tag
                </label>
                <input
                  value={heroForm.eyebrow || ''}
                  onChange={(e) => setHeroForm({ ...heroForm, eyebrow: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E5E0]"
                />
              </div>
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Headline
                </label>
                <input
                  value={heroForm.title || ''}
                  onChange={(e) => setHeroForm({ ...heroForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-[#E5E5E0]"
                />
              </div>
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Subtitle
                </label>
                <textarea
                  rows={2}
                  value={heroForm.subtitle || ''}
                  onChange={(e) =>
                    setHeroForm({ ...heroForm, subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-[#E5E5E0]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={heroForm.cta_label || ''}
                  onChange={(e) =>
                    setHeroForm({ ...heroForm, cta_label: e.target.value })
                  }
                  placeholder="Primary CTA Label"
                  className="px-3 py-2 border border-[#E5E5E0]"
                />
                <input
                  value={heroForm.cta_link || ''}
                  onChange={(e) =>
                    setHeroForm({ ...heroForm, cta_link: e.target.value })
                  }
                  placeholder="/shop"
                  className="px-3 py-2 font-mono border border-[#E5E5E0]"
                />
              </div>
              <div>
                <label className="block font-mono uppercase tracking-[0.12em] text-[#6B6B6B] mb-1">
                  Hero Image URL
                </label>
                <input
                  value={heroForm.image_url || ''}
                  onChange={(e) =>
                    setHeroForm({ ...heroForm, image_url: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-[#E5E5E0]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono uppercase tracking-[0.12em] text-[#6B6B6B]">
                Live Hero Preview
              </p>
              <SafeImage
                src={heroForm.image_url}
                alt="Hero preview"
                className="w-full h-56 object-cover border border-[#E5E5E0]"
              />
            </div>
          </div>
        </section>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="px-6 py-3 bg-[#111111] text-white font-mono uppercase tracking-[0.14em] cursor-pointer"
          >
            Publish Homepage Content
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[#2D4A3E]">
              <Check className="w-4 h-4" /> Published to Storefront
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

export default AdminContent;
