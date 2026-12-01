import React, { useState } from 'react';
import { LogOut, Menu, ShoppingBag, User, X } from 'lucide-react';
import { GoogleIcon, GoogleSignInButton } from './GoogleSignInButton';
import { formatAuthError, useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';

export type AppRoute =
  | '/'
  | '/shop'
  | '/weekly-box'
  | '/subscriptions'
  | '/about'
  | '/contact'
  | '/checkout'
  | '/login'
  | '/register'
  | '/admin-setup'
  | '/dashboard'
  | '/admin'
  | `/order-confirmation/${string}`;

interface NavbarProps {
  currentPath: string;
  navigate: (path: string) => void;
}

export function Navbar({ currentPath, navigate }: NavbarProps) {
  const { firebaseUser, isAdmin, loginWithGoogle, logout } = useAuth();
  const { settings, cartCount, setCartOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [navError, setNavError] = useState('');

  const navItems = [
    { label: 'Shop', path: '/shop' },
    { label: 'Weekly Box', path: '/weekly-box' },
    { label: 'Subscriptions', path: '/subscriptions' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    setNavError('');
    navigate(path);
  };

  const handleNavbarGoogleLogin = async () => {
    setNavError('');
    setGoogleLoading(true);
    try {
      const result = await loginWithGoogle();
      setMobileOpen(false);
      if (result.isAdmin) {
        navigate('/admin');
      } else if (result.isOwnerEmail) {
        navigate('/admin-setup');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setNavError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAFBF9]/95 backdrop-blur-sm border-b border-[#E2E8E3]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex items-center gap-2 text-left min-w-0 shrink cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B5E3A] rounded"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="2" y="9" width="24" height="16" rx="3" stroke="#1B5E3A" strokeWidth="2" />
            <path d="M2 14H26" stroke="#1B5E3A" strokeWidth="1.75" />
            <path
              d="M14 9C14 5.5 17 3 20.5 3C20.5 6.5 17.5 9 14 9Z"
              fill="#1B5E3A"
            />
            <path
              d="M14 9C14 6 11.5 3.8 8.5 3.8C8.5 6.8 11 9 14 9Z"
              stroke="#1B5E3A"
              strokeWidth="1.75"
              fill="#DDF0E4"
            />
          </svg>
          <span className="font-display text-sm sm:text-lg font-semibold tracking-tight text-[#111C16] truncate">
            {settings.businessName || 'Organic Veg Box'}
          </span>
        </button>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#4F6056]">
          {navItems.map((item) => {
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1B5E3A] border-b-2 border-[#1B5E3A]'
                    : 'hover:text-[#111C16]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping cart"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs sm:text-sm font-medium text-[#111C16] bg-white border border-[#DCE5DF] rounded-lg hover:bg-[#F3F6F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#1B5E3A]" />
            <span className="font-mono text-xs">{cartCount}</span>
          </button>

          {firebaseUser ? (
            <>
              <button
                type="button"
                onClick={() => handleNav(isAdmin ? '/admin' : '/dashboard')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B5E3A] rounded-lg hover:bg-[#154A2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>{isAdmin ? 'Admin Console' : 'My Account'}</span>
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                title={`Signed in as ${firebaseUser.email || 'user'} — Sign out`}
                aria-label="Sign out"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#4F6056] bg-white border border-[#DCE5DF] rounded-lg hover:bg-[#F3F6F4] hover:text-[#111C16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={googleLoading}
                onClick={() => void handleNavbarGoogleLogin()}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-medium text-[#111C16] bg-white border border-[#DCE5DF] rounded-lg hover:bg-[#F3F6F4] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GoogleIcon size={16} />
                <span>{googleLoading ? 'Signing in...' : 'Google Sign In'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleNav('/login')}
                className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-[#1B5E3A] rounded-lg hover:bg-[#154A2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 text-[#111C16] rounded-lg border border-[#DCE5DF] bg-white shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>
        </div>
      </div>

      {navError && (
        <div className="bg-[#FEF2F2] border-t border-[#FECACA] px-4 py-2 text-xs text-[#B91C1C] flex items-center justify-between gap-4 max-w-7xl mx-auto">
          <span>{navError}</span>
          <button
            type="button"
            onClick={() => setNavError('')}
            className="font-medium underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E8E3] bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => handleNav(item.path)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                currentPath === item.path
                  ? 'bg-[#EEF5F0] text-[#1B5E3A]'
                  : 'text-[#4F6056] hover:bg-[#F6F8F6]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-[#E2E8E3] space-y-2">
            {firebaseUser ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav(isAdmin ? '/admin' : '/dashboard')}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#1B5E3A] rounded-lg cursor-pointer"
                >
                  {isAdmin ? 'Admin Console' : 'My Account'}
                </button>
                <GoogleSignInButton
                  onClick={handleNavbarGoogleLogin}
                  loading={googleLoading}
                  label="Switch Google Account"
                />
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout();
                  }}
                  className="w-full px-4 py-2 text-xs font-medium text-[#4F6056] border border-[#DCE5DF] rounded-lg cursor-pointer"
                >
                  Sign Out ({firebaseUser.email})
                </button>
              </>
            ) : (
              <>
                <GoogleSignInButton
                  onClick={handleNavbarGoogleLogin}
                  loading={googleLoading}
                  label="Continue with Google"
                />
                <button
                  type="button"
                  onClick={() => handleNav('/login')}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#1B5E3A] rounded-lg cursor-pointer"
                >
                  Sign In / Register with Email
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
