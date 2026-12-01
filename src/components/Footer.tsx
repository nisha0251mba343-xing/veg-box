import React from 'react';
import { useStore } from '../contexts/StoreContext';

export function Footer({ navigate }: { navigate: (path: string) => void }) {
  const { settings } = useStore();

  return (
    <footer className="bg-[#111C16] text-[#D7E2DB] border-t border-[#1E3026]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">
              {settings.businessName || 'Organic Veg Box'}
            </h2>
            <p className="text-sm text-[#A6B9AE] max-w-md leading-relaxed">
              Fresh, seasonal, and transparently sourced vegetables delivered to your doorstep in{' '}
              {settings.location || 'Dehradun, Uttarakhand, India'}.
            </p>
            <p className="text-xs text-[#8AA093]">
              Operating location: {settings.location || 'Dehradun, Uttarakhand, India'}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Explore</h3>
            <ul className="space-y-2 text-sm text-[#A6B9AE]">
              <li>
                <button type="button" onClick={() => navigate('/shop')} className="hover:text-white cursor-pointer">
                  Product Catalogue
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/weekly-box')} className="hover:text-white cursor-pointer">
                  Weekly Vegetable Box
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/subscriptions')} className="hover:text-white cursor-pointer">
                  Subscription Plans
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-white cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-white cursor-pointer">
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Contact & Portal</h3>
            <ul className="space-y-2 text-sm text-[#A6B9AE]">
              <li>{settings.contactAddress || 'Dehradun, Uttarakhand'}</li>
              {settings.contactEmail && <li>{settings.contactEmail}</li>}
              {settings.contactPhone && <li>{settings.contactPhone}</li>}
              {settings.operatingHours && <li>Hours: {settings.operatingHours}</li>}
              <li className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/admin-setup')}
                  className="text-xs text-[#8CD1A8] hover:text-white underline cursor-pointer"
                >
                  Owner Account Setup & Admin
                </button>
              </li>
            </ul>
            {(settings.socialLinks?.instagram ||
              settings.socialLinks?.facebook ||
              settings.socialLinks?.whatsapp) && (
              <div className="flex items-center gap-4 pt-2 text-xs text-[#A6B9AE]">
                {settings.socialLinks.instagram && (
                  <a
                    href={settings.socialLinks.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white"
                  >
                    Instagram
                  </a>
                )}
                {settings.socialLinks.facebook && (
                  <a
                    href={settings.socialLinks.facebook}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white"
                  >
                    Facebook
                  </a>
                )}
                {settings.socialLinks.whatsapp && (
                  <a
                    href={settings.socialLinks.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white"
                  >
                    WhatsApp
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#1E3026] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8AA093]">
          <p>
            © {new Date().getFullYear()} {settings.businessName || 'Organic Veg Box'}. Dehradun, Uttarakhand.
          </p>
          <p>
            Payments currently settled via Cash on Delivery or manual confirmation.
          </p>
        </div>
      </div>
    </footer>
  );
}
