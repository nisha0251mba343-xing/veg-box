import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { IMAGE_ASSETS } from '../lib/defaults';

export function WeeklyBoxPage({ navigate }: { navigate: (path: string) => void }) {
  const { products, settings, addToCart, setCartOpen } = useStore();
  const [qty, setQty] = useState(1);

  const weeklyBox = useMemo(
    () => products.find((p) => p.isWeeklyBox) || products[0],
    [products]
  );

  if (!weeklyBox) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-sm text-[#4F6056]">Weekly box configuration is loading.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Image */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E2E8E3] bg-[#F3F6F4]">
            <img
              src={weeklyBox.imageUrl || IMAGE_ASSETS.weeklyBox}
              alt={weeklyBox.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="text-xs text-[#5B6D62]">
            {weeklyBox.isDemoSample
              ? 'Proposed weekly box entry — price, contents, weight, and stock status are managed directly from the Admin Dashboard.'
              : 'Configured weekly seasonal vegetable box.'}
          </p>
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-6 bg-white border border-[#E2E8E3] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#1B5E3A]">
              {weeklyBox.categoryName} · Dehradun Home Delivery
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#111C16]">
              {weeklyBox.name}
            </h1>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="font-mono text-2xl font-semibold text-[#111C16]">
                ₹{weeklyBox.price}
              </span>
              <span className="text-sm text-[#5B6D62]">/ {weeklyBox.unit}</span>
            </div>
            <p
              className={`text-xs font-medium ${
                weeklyBox.isAvailable ? 'text-[#1B5E3A]' : 'text-[#9A3412]'
              }`}
            >
              {weeklyBox.isAvailable
                ? 'In Stock — Confirmed by Administrator'
                : 'Stock Unconfirmed — Administrator must enable availability before checkout'}
            </p>
          </div>

          <p className="text-sm text-[#4F6056] leading-relaxed">{weeklyBox.description}</p>

          <div className="p-4 bg-[#FAFBF9] border border-[#E2E8E3] rounded-xl space-y-2">
            <h2 className="text-xs font-semibold text-[#111C16] uppercase tracking-wide">
              Admin-Managed Box Contents
            </h2>
            <p className="text-sm text-[#4F6056] leading-relaxed">
              {weeklyBox.boxContents ||
                'Contents and exact weight are configured by the administrator prior to dispatch.'}
            </p>
          </div>

          {weeklyBox.sourcingInfo && (
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-[#111C16]">Sourcing Notes</h3>
              <p className="text-sm text-[#4F6056]">{weeklyBox.sourcingInfo}</p>
            </div>
          )}

          <div className="space-y-2 text-sm text-[#4F6056]">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#1B5E3A]" />
              <span>Service areas: {settings.deliveryAreas || 'Dehradun, Uttarakhand'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#1B5E3A]" />
              <span>
                Delivery fee: {settings.deliveryFee === 0 ? 'Free' : `₹${settings.deliveryFee}`}
                {settings.freeDeliveryThreshold
                  ? ` (Free on orders ₹${settings.freeDeliveryThreshold}+)`
                  : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#1B5E3A]" />
              <span>Payment: Cash on Delivery or Manual UPI on Delivery</span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EEF2EF] space-y-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-[#111C16]">Quantity</span>
              <div className="inline-flex items-center border border-[#DCE5DF] rounded-lg">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2 text-[#4F6056] hover:text-[#111C16] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 font-mono text-sm">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  className="p-2 text-[#4F6056] hover:text-[#111C16] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!weeklyBox.isAvailable}
                onClick={() => addToCart(weeklyBox, qty)}
                className="px-5 py-3 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] disabled:bg-[#DCE5DF] disabled:text-[#5B6D62] disabled:cursor-not-allowed cursor-pointer"
              >
                {weeklyBox.isAvailable ? 'Add to Cart' : 'Awaiting Admin Stock Confirmation'}
              </button>
              <button
                type="button"
                disabled={!weeklyBox.isAvailable}
                onClick={() => {
                  addToCart(weeklyBox, qty);
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="px-5 py-3 bg-white border border-[#DCE5DF] text-[#111C16] text-sm font-medium rounded-lg hover:bg-[#F3F6F4] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Buy Now
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/subscriptions')}
              className="w-full py-2.5 text-sm font-medium text-[#1B5E3A] hover:underline cursor-pointer"
            >
              Prefer recurring weekly deliveries? Explore Subscriptions →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
