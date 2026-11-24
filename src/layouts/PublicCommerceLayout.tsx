import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useAppState } from '../app/AppStateContext';
import { useRouter } from '../app/router';
import { BrandMark } from '../components/BrandMark';
import { StorageRecoveryNotice } from '../components/shared';
import { isValidEmail } from '../utils/validation';

const PUBLIC_NAV_LINKS = [
  { label: 'Shop', to: '/shop' },
  { label: 'Distributors', to: '/distributors' },
  { label: 'Learn', to: '/learn' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function PublicCommerceLayout({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { cart, demoSession, pushToast } = useAppState();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newsletterEmail)) {
      pushToast('Enter a valid email address', 'warning');
      return;
    }
    setNewsletterSaved(true);
    setNewsletterEmail('');
    pushToast('Newsletter preference recorded (prototype)', 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFEFA] text-[#252B25]">
      <StorageRecoveryNotice />

      <header className="sticky top-0 z-30 border-b border-[#E4E5DC] bg-[#FFFEFA]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#1D472D] hover:bg-[#F5F1E5] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="cursor-pointer focus-visible:outline-2"
              aria-label="Nature Field home"
            >
              <BrandMark />
            </button>
          </div>

          <nav aria-label="Main storefront navigation" className="hidden lg:flex items-center gap-7">
            {PUBLIC_NAV_LINKS.map((link) => {
              const active = pathname.startsWith(link.to);
              return (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => navigate(link.to)}
                  className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#285B3B] underline decoration-[#C34740] decoration-2 underline-offset-8'
                      : 'text-[#252B25] hover:text-[#285B3B]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/search')}
              aria-label="Search products and guides"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer"
            >
              <Search className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/account')}
              aria-label="Customer account"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer"
            >
              <User className="w-4.5 h-4.5" />
              {demoSession.isAuthenticated && demoSession.role === 'customer' && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#285B3B]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/cart')}
              aria-label={`Shopping bag with ${cartCount} items`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-[#F5F1E5] px-3 py-2 text-sm font-medium text-[#1D472D] hover:bg-[#EAE3D0] cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums font-mono">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#FFFEFA] p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E5DC] pb-4">
              <BrandMark size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#5A6258] hover:bg-[#F5F1E5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="mt-4 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  navigate('/');
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#252B25] hover:bg-[#F5F1E5]"
              >
                Home
              </button>
              {PUBLIC_NAV_LINKS.map((link) => (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => {
                    navigate(link.to);
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#252B25] hover:bg-[#F5F1E5]"
                >
                  {link.label}
                </button>
              ))}
            </nav>
            <div className="mt-6 border-t border-[#E4E5DC] pt-4 space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#6F734B]">
                Portals &amp; Accounts
              </p>
              <button
                type="button"
                onClick={() => {
                  navigate('/account');
                  setMobileMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#252B25] hover:bg-[#F5F1E5]"
              >
                Customer Account
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/distributor');
                  setMobileMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#252B25] hover:bg-[#F5F1E5]"
              >
                Distributor Centre
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/admin');
                  setMobileMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#252B25] hover:bg-[#F5F1E5]"
              >
                Business Admin Portal
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/screen-map');
                  setMobileMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#252B25] hover:bg-[#F5F1E5]"
              >
                60-Screen Register
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="mt-16 bg-[#1D472D] text-[#FFFEFA]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <BrandMark inverted />
              <p className="text-xs leading-relaxed text-[#DDE5D5]">
                New Nature Beauty Cosmetics Ltd. Botanical haircare and natural beauty routines,
                structured commerce, and partner onboarding platform (Frontend Prototype).
              </p>
              <p className="text-xs text-[#A4B07C]">
                Lagos Head Office [Address TBC] · hello@naturefield.example
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A4B07C]">
                Explore &amp; Care
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#EDF2EA]">
                <li>
                  <button type="button" onClick={() => navigate('/shop')} className="hover:underline cursor-pointer">
                    Shop All Products
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/about')} className="hover:underline cursor-pointer">
                    About Nature Field
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/learn')} className="hover:underline cursor-pointer">
                    Haircare Journal
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/help')} className="hover:underline cursor-pointer">
                    Help &amp; Ordering FAQs
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/contact')} className="hover:underline cursor-pointer">
                    Contact Support
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A4B07C]">
                Portals &amp; Policies
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#EDF2EA]">
                <li>
                  <button type="button" onClick={() => navigate('/distributors')} className="hover:underline cursor-pointer">
                    Distributor Opportunity
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/distributor/application-status')} className="hover:underline cursor-pointer">
                    Check Application Status
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/account/auth')} className="hover:underline cursor-pointer">
                    Customer Portal
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/distributor/auth')} className="hover:underline cursor-pointer">
                    Distributor Centre
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/admin/auth')} className="hover:underline cursor-pointer">
                    Staff / Admin Console
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A4B07C]">
                Newsletter
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#DDE5D5]">
                Receive botanical haircare notes and seasonal product updates.
              </p>
              <form onSubmit={handleNewsletterSubmit} className="mt-3 flex gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Newsletter email address"
                  className="min-w-0 flex-1 rounded-lg border border-[#3B6D4E] bg-[#163823] px-3 py-2 text-xs text-white placeholder:text-[#9BB09D] focus:border-[#A4B07C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#C34740] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A32A24] cursor-pointer shrink-0"
                >
                  Join
                </button>
              </form>
              {newsletterSaved && (
                <p className="mt-2 text-xs text-[#A4B07C]">
                  Subscribed in local demo state.
                </p>
              )}
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-[#2E5D40] pt-6 text-xs text-[#BCC8BA] sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 New Nature Beauty Cosmetics Ltd. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" onClick={() => navigate('/policies/shipping')} className="hover:text-white cursor-pointer">
                Shipping Policy
              </button>
              <button type="button" onClick={() => navigate('/policies/returns')} className="hover:text-white cursor-pointer">
                Returns &amp; Refunds
              </button>
              <button type="button" onClick={() => navigate('/policies/terms')} className="hover:text-white cursor-pointer">
                Terms of Service
              </button>
              <button type="button" onClick={() => navigate('/policies/privacy')} className="hover:text-white cursor-pointer">
                Privacy Notice
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
