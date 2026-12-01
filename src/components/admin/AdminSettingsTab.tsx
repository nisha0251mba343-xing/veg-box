import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import type { PublicBusinessSettings } from '../../types';

export function AdminSettingsTab({ settings }: { settings: PublicBusinessSettings }) {
  const [form, setForm] = useState<PublicBusinessSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    try {
      await setDoc(doc(db, 'businessSettings', 'public'), {
        ...form,
        deliveryFee: Number(form.deliveryFee || 0),
        minOrderAmount: Number(form.minOrderAmount || 0),
        freeDeliveryThreshold: Number(form.freeDeliveryThreshold || 0),
        weeklyBoxPrice: Number(form.weeklyBoxPrice || 0),
        monthlyPlanPrice: Number(form.monthlyPlanPrice || 0),
        updatedAt: serverTimestamp(),
      });
      setStatusMsg('Business settings updated across the storefront.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#111C16]">Business Settings</h2>
        <p className="text-sm text-[#4F6056]">
          Configure public storefront details, contact information, delivery charges, and homepage messaging.
        </p>
      </div>

      {statusMsg && (
        <p className="text-xs text-[#14472B] bg-[#EEF5F0] px-4 py-2.5 rounded-lg">{statusMsg}</p>
      )}

      <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
        <h3 className="font-semibold text-base text-[#111C16]">Store & Contact Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Business Name</label>
            <input
              type="text"
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Location</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Public Email</label>
            <input
              type="email"
              value={form.contactEmail || ''}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              placeholder="Optional public email"
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Public Phone</label>
            <input
              type="text"
              value={form.contactPhone || ''}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              placeholder="Optional phone number"
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#4F6056] mb-1">
              Dispatch / Office Address
            </label>
            <input
              type="text"
              value={form.contactAddress || ''}
              onChange={(e) => setForm({ ...form, contactAddress: e.target.value })}
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#4F6056] mb-1">
              Delivery Areas (Dehradun Zones)
            </label>
            <input
              type="text"
              value={form.deliveryAreas || ''}
              onChange={(e) => setForm({ ...form, deliveryAreas: e.target.value })}
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">
              Operating Hours
            </label>
            <input
              type="text"
              value={form.operatingHours || ''}
              onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
        <h3 className="font-semibold text-base text-[#111C16]">Pricing & Delivery Rules</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">
              Delivery Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.deliveryFee}
              onChange={(e) => setForm({ ...form, deliveryFee: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">
              Minimum Order (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">
              Free Delivery Over (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.freeDeliveryThreshold || 0}
              onChange={(e) =>
                setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })
              }
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">
              Weekly Box Price (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.weeklyBoxPrice}
              onChange={(e) => setForm({ ...form, weeklyBoxPrice: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4 text-sm">
        <h3 className="font-semibold text-base text-[#111C16]">Homepage & Sourcing Copy</h3>
        <div>
          <label className="block text-xs font-medium text-[#4F6056] mb-1">Hero Headline</label>
          <input
            type="text"
            value={form.heroHeadline || ''}
            onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
            className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#4F6056] mb-1">Hero Subheadline</label>
          <textarea
            rows={2}
            value={form.heroSubheadline || ''}
            onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
            className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#4F6056] mb-1">
            Sourcing Transparency Statement
          </label>
          <textarea
            rows={3}
            value={form.sourcingStatement || ''}
            onChange={(e) => setForm({ ...form, sourcingStatement: e.target.value })}
            className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#4F6056] mb-1">
            Certifications Disclosure Note
          </label>
          <textarea
            rows={2}
            value={form.certificationsNote || ''}
            onChange={(e) => setForm({ ...form, certificationsNote: e.target.value })}
            className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Instagram URL</label>
            <input
              type="url"
              value={form.socialLinks?.instagram || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  socialLinks: { ...form.socialLinks, instagram: e.target.value },
                })
              }
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">Facebook URL</label>
            <input
              type="url"
              value={form.socialLinks?.facebook || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  socialLinks: { ...form.socialLinks, facebook: e.target.value },
                })
              }
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6056] mb-1">WhatsApp Link</label>
            <input
              type="url"
              value={form.socialLinks?.whatsapp || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  socialLinks: { ...form.socialLinks, whatsapp: e.target.value },
                })
              }
              className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-3 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] cursor-pointer"
      >
        {saving ? 'Saving Settings...' : 'Save Business Settings'}
      </button>
    </form>
  );
}
