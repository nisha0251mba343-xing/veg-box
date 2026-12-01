import React from 'react';
import { useStore } from '../contexts/StoreContext';
import { IMAGE_ASSETS } from '../lib/defaults';

export function AboutPage({ navigate }: { navigate: (path: string) => void }) {
  const { settings } = useStore();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-4">
        <p className="text-xs font-medium text-[#1B5E3A]">
          {settings.location || 'Dehradun, Uttarakhand, India'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#111C16]">
          About {settings.businessName || 'Organic Veg Box'}
        </h1>
        <p className="text-base sm:text-lg text-[#4F6056] leading-relaxed">
          Organic Veg Box is a Dehradun-based vegetable delivery venture focused on making healthy everyday cooking more convenient through fresh, seasonal vegetable boxes, transparent sourcing notes, and flexible doorstep delivery.
        </p>
      </div>

      <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#E2E8E3] bg-[#F3F6F4]">
        <img
          src={IMAGE_ASSETS.farmSourcing}
          alt="Terraced agricultural land in Uttarakhand"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#111C16]">
            Why We Built This Venture
          </h2>
          <p className="text-sm text-[#4F6056] leading-relaxed">
            Busy working families and households in Dehradun often spend valuable time navigating crowded markets with inconsistent quality and little visibility into where produce comes from. Organic Veg Box offers a simple, predictable alternative delivered straight to your doorstep.
          </p>
        </div>

        <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#111C16]">
            Commitment to Honest Sourcing
          </h2>
          <p className="text-sm text-[#4F6056] leading-relaxed">
            {settings.sourcingStatement}
          </p>
          <p className="text-xs text-[#5B6D62] pt-2 border-t border-[#EEF2EF]">
            {settings.certificationsNote}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] cursor-pointer"
        >
          Browse Produce
        </button>
        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="px-6 py-3 bg-white border border-[#DCE5DF] text-[#111C16] text-sm font-medium rounded-lg hover:bg-[#F3F6F4] cursor-pointer"
        >
          Get in Touch
        </button>
      </div>
    </div>
  );
}
