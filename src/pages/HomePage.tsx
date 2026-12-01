import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Sprout, Truck, CalendarCheck, ShieldCheck } from 'lucide-react';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { IMAGE_ASSETS } from '../lib/defaults';
import { ProductCard } from '../components/ProductCard';
import type { Product } from '../types';

export function HomePage({ navigate }: { navigate: (path: string) => void }) {
  const { firebaseUser, loginWithGoogle } = useAuth();
  const { settings, products } = useStore();
  const [openFaq, setOpenFaq] = useState<string | null>(settings.faqs?.[0]?.id || null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const featuredProducts = products.slice(0, 3);

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6 py-4">
            <p className="text-xs font-medium tracking-wide text-[#1B5E3A]">
              {settings.location || 'Dehradun, Uttarakhand, India'} · Seasonal Produce Delivery
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#111C16] leading-[1.12] [text-wrap:balance]">
              {settings.heroHeadline || 'Fresh Vegetables. Delivered to Your Doorstep.'}
            </h1>
            <p className="text-base sm:text-lg text-[#4F6056] leading-relaxed max-w-xl">
              {settings.heroSubheadline ||
                'Discover fresh, seasonal vegetables with convenient home delivery in Dehradun from Organic Veg Box. Make everyday vegetable shopping simpler.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/subscriptions')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-[#DCE5DF] text-[#111C16] text-sm font-medium rounded-lg hover:bg-[#F3F6F4] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Explore Subscription</span>
              </button>
              {!firebaseUser && (
                <GoogleSignInButton
                  loading={googleLoading}
                  onClick={async () => {
                    setAuthError('');
                    setGoogleLoading(true);
                    try {
                      const res = await loginWithGoogle();
                      if (res.isAdmin) navigate('/admin');
                      else if (res.isOwnerEmail) navigate('/admin-setup');
                      else navigate('/dashboard');
                    } catch (err) {
                      setAuthError(formatAuthError(err));
                    } finally {
                      setGoogleLoading(false);
                    }
                  }}
                  label="Sign in with Google"
                  className="!w-auto py-3 px-5"
                />
              )}
            </div>
            {authError && (
              <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg max-w-md">
                {authError}
              </p>
            )}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#E2E8E3]">
              <div>
                <p className="font-mono text-lg font-semibold text-[#111C16]">
                  ₹{settings.weeklyBoxPrice || 499}
                </p>
                <p className="text-xs text-[#5B6D62]">Proposed Weekly Box</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-[#111C16]">
                  {settings.deliveryFee === 0 ? 'Free' : `₹${settings.deliveryFee}`}
                </p>
                <p className="text-xs text-[#5B6D62]">Standard Delivery</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#111C16]">COD / Manual UPI</p>
                <p className="text-xs text-[#5B6D62]">Pay on Delivery</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#E2E8E3] bg-[#F3F6F4]">
              <img
                src={IMAGE_ASSETS.heroVegBox}
                alt="Fresh seasonal Indian vegetables in a wooden crate and woven basket"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Organic Veg Box */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10 space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C16]">
            Why Choose Organic Veg Box
          </h2>
          <p className="text-sm sm:text-base text-[#4F6056]">
            Designed for Dehradun households seeking fresh, seasonal produce without daily market runs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
            <Sprout className="w-6 h-6 text-[#1B5E3A]" />
            <h3 className="text-base font-semibold text-[#111C16]">Fresh & Seasonal</h3>
            <p className="text-sm text-[#4F6056] leading-relaxed">
              Curated around in-season vegetables so everyday meals stay crisp, varied, and flavourful.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#1B5E3A]" />
            <h3 className="text-base font-semibold text-[#111C16]">Transparent Sourcing</h3>
            <p className="text-sm text-[#4F6056] leading-relaxed">
              Clear sourcing notes per item with no unverified pesticide-free or certification claims.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
            <CalendarCheck className="w-6 h-6 text-[#1B5E3A]" />
            <h3 className="text-base font-semibold text-[#111C16]">Flexible Plans</h3>
            <p className="text-sm text-[#4F6056] leading-relaxed">
              Order single boxes on demand or choose weekly and admin-configured monthly plans.
            </p>
          </div>

          <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
            <Truck className="w-6 h-6 text-[#1B5E3A]" />
            <h3 className="text-base font-semibold text-[#111C16]">Doorstep Convenience</h3>
            <p className="text-sm text-[#4F6056] leading-relaxed">
              Scheduled delivery across configured Dehradun neighbourhoods with clear order tracking.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white border-y border-[#E2E8E3] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C16]">
              How It Works
            </h2>
            <p className="text-sm sm:text-base text-[#4F6056]">
              Three straightforward steps from selection to your kitchen counter.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-[#1B5E3A]">01. Select</p>
              <h3 className="text-lg font-semibold text-[#111C16]">Choose Your Box or Produce</h3>
              <p className="text-sm text-[#4F6056] leading-relaxed">
                Pick the Weekly Vegetable Box or individual seasonal vegetables from our live catalogue.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-[#1B5E3A]">02. Schedule</p>
              <h3 className="text-lg font-semibold text-[#111C16]">Confirm Delivery Details</h3>
              <p className="text-sm text-[#4F6056] leading-relaxed">
                Enter your Dehradun delivery address, preferred delivery date, and pay via Cash on Delivery or manual UPI.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-[#1B5E3A]">03. Receive</p>
              <h3 className="text-lg font-semibold text-[#111C16]">Track & Enjoy Fresh Produce</h3>
              <p className="text-sm text-[#4F6056] leading-relaxed">
                Follow live status updates in your Customer Dashboard from confirmation to doorstep arrival.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Vegetable Boxes & Produce */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C16]">
              Featured Catalogue
            </h2>
            <p className="text-sm text-[#4F6056]">
              Live entries managed in the Admin Dashboard. Availability reflects administrator confirmation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-sm font-medium text-[#1B5E3A] hover:underline whitespace-nowrap cursor-pointer"
          >
            View Full Catalogue →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onInspect={(p) =>
                p.isWeeklyBox ? navigate('/weekly-box') : setSelectedProduct(p)
              }
            />
          ))}
        </div>
      </section>

      {/* Freshness & Sourcing Transparency */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-[#E2E8E3] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 min-h-[280px] bg-[#F3F6F4]">
            <img
              src={IMAGE_ASSETS.farmSourcing}
              alt="Terraced vegetable fields in the Himalayan foothills near Dehradun"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C16]">
              Honest Sourcing & Transparency
            </h2>
            <p className="text-sm sm:text-base text-[#4F6056] leading-relaxed">
              {settings.sourcingStatement}
            </p>
            <p className="text-xs text-[#5B6D62] leading-relaxed border-t border-[#EEF2EF] pt-4">
              {settings.certificationsNote}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="text-sm font-medium text-[#1B5E3A] hover:underline cursor-pointer"
              >
                Read About Organic Veg Box →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Testimonials (Sample Placeholders) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C16]">
            Customer Feedback
          </h2>
          <p className="text-xs text-[#5B6D62]">
            Sample placeholders shown until verified customer reviews are added in the Admin Dashboard.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(settings.testimonials || []).map((t) => (
            <div key={t.id} className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3">
              <p className="text-sm text-[#111C16] leading-relaxed">“{t.quote}”</p>
              <div className="flex items-center gap-2 text-xs text-[#5B6D62]">
                <span className="font-semibold text-[#111C16]">{t.author}</span>
                <span aria-hidden="true">·</span>
                <span>{t.locality}</span>
                {t.isSample && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Sample Placeholder</span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C16] mb-6">
          Frequently Asked Questions
        </h2>
        <div className="bg-white border border-[#E2E8E3] rounded-xl divide-y divide-[#EEF2EF]">
          {(settings.faqs || []).map((faq) => {
            const isOpen = openFaq === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-medium text-[#111C16]">
                    {faq.question}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#4F6056] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#4F6056] shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#4F6056] leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#EEF5F0] border border-[#D4E6D9] rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl font-semibold text-[#111C16]">
              Questions about delivery areas or boxes?
            </h2>
            <p className="text-sm text-[#4F6056]">
              Send an enquiry directly through our Contact page and it will be logged for the Organic Veg Box team.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="px-6 py-3 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] transition-colors whitespace-nowrap cursor-pointer"
          >
            Contact Us
          </button>
        </div>
      </section>

      {/* Quick Product Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE5DF] rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex justify-between items-start gap-4">
              <div>
                <p className="text-xs text-[#5B6D62]">{selectedProduct.categoryName}</p>
                <h3 className="font-display text-xl font-semibold text-[#111C16]">
                  {selectedProduct.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="text-sm text-[#4F6056] hover:text-[#111C16] cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-sm text-[#4F6056] leading-relaxed">{selectedProduct.description}</p>
            {selectedProduct.sourcingInfo && (
              <p className="text-xs text-[#5B6D62]">Source: {selectedProduct.sourcingInfo}</p>
            )}
            <div className="flex items-center justify-between pt-3 border-t border-[#EEF2EF]">
              <span className="font-mono text-lg font-semibold text-[#111C16]">
                ₹{selectedProduct.price} / {selectedProduct.unit}
              </span>
              <span className="text-xs font-medium text-[#4F6056]">
                {selectedProduct.isAvailable ? 'Available' : 'Unconfirmed / Out of Stock'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
