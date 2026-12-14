import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Home, Menu, Search, ShoppingBag, Store, User, X } from 'lucide-react';
import { useAppState } from '../app/AppStateContext';
import { useRouter } from '../app/router';
import { BrandMark } from '../components/BrandMark';
import { StorageRecoveryNotice } from '../components/shared';
import { FloatingCart } from '../features/commerce/FloatingCart';
import { isValidEmail } from '../utils/validation';
import { errorText, isStatus, platformApi } from '../features/console/api';
import '../features/commerce/storefront-cart.css';

declare const __NF_DEMO__: boolean;
declare const __NF_INSPECTOR__: boolean;
declare const __NF_CONNECTED__: boolean;

export const StorefrontCartContext = createContext<(() => void) | null>(null);

const PUBLIC_NAV_LINKS = [
  { label: 'Shop', to: '/shop' },
  { label: 'Distributors', to: '/distributors' },
  { label: 'Learn', to: '/learn' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function PublicCommerceLayout({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { cart, demoSession, pushToast, simulation } = useAppState();
  const demo = __NF_DEMO__ || (__NF_INSPECTOR__ && simulation);
  const orderingSupported = demo || __NF_CONNECTED__;
  const [liveCartCount, setLiveCartCount] = useState<number | null>(null);
  const [cartError, setCartError] = useState('');
  const [cartVersion, setCartVersion] = useState(0);
  const refreshCart = useCallback(() => setCartVersion(v => v + 1), []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openPanel, setOpenPanel] = useState<null | 'shop' | 'needs' | 'distributors'>(null);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [cookieConsent, setCookieConsent] = useState<string | null>(() => {
    try { return localStorage.getItem('nf-cookie-consent'); } catch { return null; }
  });
  const [showCookieManage, setShowCookieManage] = useState(false);
  const saveCookieConsent = (choice: string) => {
    try { localStorage.setItem('nf-cookie-consent', choice); } catch {}
    setCookieConsent(choice);
    setShowCookieManage(false);
  };
  const openCookieSettings = () => {
    try { localStorage.removeItem('nf-cookie-consent'); } catch {}
    setCookieConsent(null);
  };
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);
  const closeMenuRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const headerBagRef = useRef<HTMLButtonElement>(null);
  const menuDialogRef = useRef<HTMLDivElement>(null);

  const cartCount = demo ? cart.reduce((sum, item) => sum + item.quantity, 0) : liveCartCount;
  const showFloatingCart = demo && !/^\/checkout(?:\/|$)/.test(pathname);

  useEffect(() => {
    if (!__NF_CONNECTED__ || demo) return;
    let active = true;
    platformApi.retailCart().then(quote => { if (active) { setLiveCartCount(quote.totalItems); setCartError(''); } }).catch(failure => {
      if (!active) return;
      if (isStatus(failure, 401) || isStatus(failure, 403)) { setLiveCartCount(0); setCartError(''); }
      else { setLiveCartCount(null); setCartError(errorText(failure, 'Your shopping bag could not be loaded.')); }
    });
    return () => { active = false; };
  }, [pathname, cartVersion, demo]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeMenuRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        menuDialogRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      ).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) {
        event.preventDefault();
        closeMenuRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      menuButtonRef.current?.focus();
    };
  }, [mobileMenuOpen]);

  const togglePanel = (panel: 'shop' | 'needs' | 'distributors') =>
    setOpenPanel(prev => prev === panel ? null : panel);

  const hoverOpenPanel = (panel: 'shop' | 'needs' | 'distributors') => {
    if (closeTimeoutRef.current) { clearTimeout(closeTimeoutRef.current); closeTimeoutRef.current = null; }
    setOpenPanel(panel);
  };
  const scheduleClosePanel = () => {
    closeTimeoutRef.current = setTimeout(() => setOpenPanel(null), 180);
  };

  useEffect(() => { setOpenPanel(null); }, [pathname]);

  useEffect(() => {
    if (!openPanel) return;
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpenPanel(null);
    };
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpenPanel(null); };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => { document.removeEventListener('mousedown', handleOutside); document.removeEventListener('keydown', handleKey); };
  }, [openPanel]);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newsletterEmail)) {
      pushToast('Enter a valid email address', 'warning');
      return;
    }
    setNewsletterSaved(true);
    setNewsletterEmail('');
    pushToast('Newsletter sign-up is unavailable', 'warning', 'Your email was not saved or sent.');
  };

  return (
    <div className={`storefront-layout min-h-screen flex flex-col bg-[#FFFEFA] text-[#252B25] pb-[var(--storefront-nav-height)] ${pathname === '/' ? 'public-home-layout' : ''}`}>
      <StorageRecoveryNotice />

      <header ref={headerRef} onMouseLeave={scheduleClosePanel} className="relative sticky top-0 z-30 border-b border-[#E4E5DC] bg-[#FFFEFA]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[calc(var(--storefront-header-height)-1px)] max-w-7xl items-center justify-between gap-4 px-4 max-[359px]:gap-1 max-[359px]:px-2 sm:px-6">
          <div className="flex items-center gap-3 shrink-0 max-[359px]:gap-1">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="xl:hidden rounded-lg p-2 text-[#1D472D] hover:bg-[#F5F1E5] cursor-pointer"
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

          <nav aria-label="Main storefront navigation" className="hidden xl:flex items-center gap-0.5">
            {/* Home */}
            <button type="button" onClick={() => navigate('/')}
              className={`inline-flex h-11 items-center rounded-md px-3 text-sm font-medium transition-colors whitespace-nowrap ${pathname === '/' ? 'font-semibold text-[#1D472D]' : 'text-[#252B25] hover:bg-[#F5F1E5]'}`}
              aria-current={pathname === '/' ? 'page' : undefined}>
              Home
            </button>

            {/* Shop = link + chevron */}
            <div className="flex items-center" onMouseEnter={() => hoverOpenPanel('shop')}>
              <button type="button" onClick={() => navigate('/shop')}
                className={`inline-flex h-11 items-center rounded-md pl-3 pr-1 text-sm font-medium transition-colors whitespace-nowrap ${pathname.startsWith('/shop') ? 'font-semibold text-[#1D472D]' : 'text-[#252B25] hover:bg-[#F5F1E5]'}`}>
                Shop
              </button>
              <button type="button" onClick={() => togglePanel('shop')}
                aria-expanded={openPanel === 'shop'} aria-controls="nav-panel-shop" aria-label="Shop menu"
                className="inline-flex h-11 w-7 items-center justify-center rounded-md text-[#252B25] hover:bg-[#F5F1E5] transition-colors">
                <ChevronDown size={15} className={`transition-transform duration-200 ${openPanel === 'shop' ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>

            {/* Haircare Needs = button only */}
            <button type="button" onClick={() => togglePanel('needs')} onMouseEnter={() => hoverOpenPanel('needs')}
              aria-expanded={openPanel === 'needs'} aria-controls="nav-panel-needs"
              className={`inline-flex h-11 items-center gap-1 rounded-md px-3 text-sm font-medium transition-colors whitespace-nowrap ${openPanel === 'needs' ? 'bg-[#F5F1E5] font-semibold text-[#1D472D]' : 'text-[#252B25] hover:bg-[#F5F1E5]'}`}>
              Haircare Needs
              <ChevronDown size={15} className={`transition-transform duration-200 ${openPanel === 'needs' ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>

            {/* Distributors = link + chevron */}
            <div className="flex items-center" onMouseEnter={() => hoverOpenPanel('distributors')}>
              <button type="button" onClick={() => navigate('/distributors')}
                className={`inline-flex h-11 items-center rounded-md pl-3 pr-1 text-sm font-medium transition-colors whitespace-nowrap ${pathname.startsWith('/distributor') ? 'font-semibold text-[#1D472D]' : 'text-[#252B25] hover:bg-[#F5F1E5]'}`}>
                Distributors
              </button>
              <button type="button" onClick={() => togglePanel('distributors')}
                aria-expanded={openPanel === 'distributors'} aria-controls="nav-panel-distributors" aria-label="Distributors menu"
                className="inline-flex h-11 w-7 items-center justify-center rounded-md text-[#252B25] hover:bg-[#F5F1E5] transition-colors">
                <ChevronDown size={15} className={`transition-transform duration-200 ${openPanel === 'distributors' ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>

            <button type="button" onClick={() => navigate('/about')}
              className={`inline-flex h-11 items-center rounded-md px-3 text-sm font-medium transition-colors whitespace-nowrap ${pathname.startsWith('/about') ? 'font-semibold text-[#1D472D]' : 'text-[#252B25] hover:bg-[#F5F1E5]'}`}>
              About
            </button>
            <button type="button" onClick={() => navigate('/contact')}
              className={`inline-flex h-11 items-center rounded-md px-3 text-sm font-medium transition-colors whitespace-nowrap ${pathname.startsWith('/contact') ? 'font-semibold text-[#1D472D]' : 'text-[#252B25] hover:bg-[#F5F1E5]'}`}>
              Contact
            </button>
          </nav>

          {/* ── Mega menu panels (positioned relative to sticky header) ── */}
          {openPanel === 'shop' && (
            <div id="nav-panel-shop" role="region" aria-label="Shop menu"
              className="nf-mega-panel absolute inset-x-0 top-full z-40 overflow-y-auto border-y border-[#E4E5DC] bg-[#FFFEFA] shadow-[0_8px_32px_rgb(0_0_0/.12)]"
              style={{ maxHeight: '70vh' }}>
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 grid gap-8 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_auto]">
                <div>
                  <p className="font-['Fraunces',_serif] text-lg font-semibold text-[#1D472D]">Shop</p>
                  <button type="button" onClick={() => { navigate('/shop'); setOpenPanel(null); }}
                    className="mt-3 inline-flex h-10 items-center rounded-full bg-[#1D472D] px-4 text-sm font-semibold text-white hover:bg-[#152f1e] transition-colors">
                    Shop all products
                  </button>
                </div>
                <div className="grid content-start gap-6">
                  <div>
                    <p className="px-3 text-[11px] font-semibold tracking-[0.14em] text-[#526256] uppercase">Categories</p>
                    <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
                      {[
                        { label: 'Hair Shampoo', to: '/shop/category/Hair%20Shampoo' },
                        { label: 'Hair Conditioner', to: '/shop/category/Hair%20Conditioner' },
                        { label: 'Hair Cream', to: '/shop/category/Hair%20Cream' },
                        { label: 'Organic', to: '/shop/category/Organic' },
                        { label: 'Styling Gel', to: '/shop/category/Styling%20%26%20Care' },
                      ].map(item => (
                        <li key={item.label}>
                          <button type="button" onClick={() => { navigate(item.to); setOpenPanel(null); }}
                            className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-[#252B25] hover:bg-[#F5F1E5] transition-colors text-left">
                            <span>{item.label}</span>
                            <ArrowRight size={13} className="ml-auto text-[#B0B8AA] opacity-0 group-hover:opacity-100" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <button type="button" onClick={() => { navigate('/shop'); setOpenPanel(null); }}
                  className="group grid w-52 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 self-start rounded-lg border border-[#E4E5DC] bg-white p-3 hover:border-[#1D472D] transition-colors text-left">
                  <img src="/assets/catalog/shampoo.jpg" alt="" loading="lazy"
                    className="aspect-[4/5] w-[4.5rem] rounded-md bg-[#F5F1E5] object-cover" />
                  <span>
                    <span className="block text-xs text-[#526256]">From the range</span>
                    <span className="mt-1 block text-sm font-semibold text-[#1D472D]">Nature Field Shampoo</span>
                    <span className="mt-1 block text-sm underline underline-offset-4 text-[#252B25]">View product</span>
                  </span>
                </button>
              </div>
            </div>
          )}

          {openPanel === 'needs' && (
            <div id="nav-panel-needs" role="region" aria-label="Haircare Needs menu"
              className="nf-mega-panel absolute inset-x-0 top-full z-40 border-y border-[#E4E5DC] bg-[#FFFEFA] shadow-[0_8px_32px_rgb(0_0_0/.12)]">
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 grid gap-8 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
                <div>
                  <p className="font-['Fraunces',_serif] text-lg font-semibold text-[#1D472D]">Haircare Needs</p>
                  <p className="mt-1 text-sm text-[#526256]">Needs follow the wording printed on each pack.</p>
                  <button type="button" onClick={() => { navigate('/shop'); setOpenPanel(null); }}
                    className="mt-3 inline-flex h-10 items-center rounded-full bg-[#1D472D] px-4 text-sm font-semibold text-white hover:bg-[#152f1e] transition-colors">
                    View all products
                  </button>
                </div>
                <div className="grid content-start gap-6">
                  <div>
                    <p className="px-3 text-[11px] font-semibold tracking-[0.14em] text-[#526256] uppercase">Shop by need</p>
                    <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
                      {[
                        { label: 'Dandruff & itch', to: '/shop?need=Dandruff+%26+itch' },
                        { label: 'Natural hair', to: '/shop?need=Natural+hair' },
                        { label: 'Moisture & softness', to: '/shop' },
                        { label: 'Scalp care', to: '/shop/category/Organic' },
                        { label: 'Everyday nourishment', to: '/shop/category/Hair%20Cream' },
                        { label: 'Styling & finish', to: '/shop/category/Styling%20%26%20Care' },
                      ].map(item => (
                        <li key={item.label}>
                          <button type="button" onClick={() => { navigate(item.to); setOpenPanel(null); }}
                            className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-sm font-medium text-[#252B25] hover:bg-[#F5F1E5] transition-colors text-left">
                            {item.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {openPanel === 'distributors' && (
            <div id="nav-panel-distributors" role="region" aria-label="Distributors menu"
              className="nf-mega-panel absolute inset-x-0 top-full z-40 border-y border-[#E4E5DC] bg-[#FFFEFA] shadow-[0_8px_32px_rgb(0_0_0/.12)]">
              <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 grid gap-8 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
                <div>
                  <p className="font-['Fraunces',_serif] text-lg font-semibold text-[#1D472D]">Distributors</p>
                  <p className="mt-1 text-sm text-[#526256]">Partner with Nature Field as a salon owner, retailer or regional distributor.</p>
                  <button type="button" onClick={() => { navigate('/distributors'); setOpenPanel(null); }}
                    className="mt-3 inline-flex h-10 items-center rounded-full bg-[#1D472D] px-4 text-sm font-semibold text-white hover:bg-[#152f1e] transition-colors">
                    Apply to distribute
                  </button>
                </div>
                <div className="grid content-start gap-6">
                  <div>
                    <p className="px-3 text-[11px] font-semibold tracking-[0.14em] text-[#526256] uppercase">Partner programme</p>
                    <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
                      {[
                        { label: 'Become a distributor', desc: 'Start your application', to: '/distributors' },
                        { label: 'Check application status', desc: 'Follow your review', to: '/distributor/application-status' },
                        { label: 'Distributor centre', desc: 'Sign in to your account', to: '/distributor' },
                      ].map(item => (
                        <li key={item.label}>
                          <button type="button" onClick={() => { navigate(item.to); setOpenPanel(null); }}
                            className="flex min-h-11 w-full flex-col justify-center rounded-md px-3 py-2 hover:bg-[#F5F1E5] transition-colors text-left">
                            <span className="text-sm font-medium text-[#252B25]">{item.label}</span>
                            <span className="text-xs text-[#526256]">{item.desc}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 max-[359px]:gap-0.5">
            <button
              type="button"
              onClick={() => navigate('/search')}
              aria-label="Search products and guides"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer max-[359px]:w-8"
            >
              <Search className="w-4.5 h-4.5" />
            </button>
            {!demoSession.isAuthenticated && (
              <button
                type="button"
                onClick={() => navigate('/account/auth')}
                className="hidden sm:inline-flex text-sm font-medium text-[#285B3B] hover:text-[#1D472D] px-3 py-2 rounded-lg hover:bg-[#F5F1E5] cursor-pointer whitespace-nowrap"
              >
                Sign in
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/account')}
              aria-label="Customer account"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer max-[359px]:w-8"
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
              ref={headerBagRef}
              type="button"
              onClick={() => navigate('/cart')}
              aria-label={orderingSupported ? cartCount === null ? 'Shopping bag' : `Shopping bag with ${cartCount} item${cartCount === 1 ? '' : 's'}` : 'Shopping unavailable'}
              disabled={!orderingSupported}
              title={orderingSupported ? undefined : 'Online ordering is not available'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E5DC] bg-[#F5F1E5] px-3 py-2 text-sm font-medium text-[#1D472D] hover:bg-[#EAE3D0] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 max-[359px]:px-2"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums font-mono">{cartCount ?? '—'}</span>
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex xl:hidden" role="dialog" aria-modal="true" aria-label="Main navigation">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div ref={menuDialogRef} className="relative z-10 flex h-full w-full flex-col bg-[#FFFEFA] p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E5DC] pb-4">
              <BrandMark size="sm" />
              <button
                ref={closeMenuRef}
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#5A6258] hover:bg-[#F5F1E5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="mt-4 flex flex-1 flex-col items-center justify-center gap-2">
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
              {demo && <button
                type="button"
                onClick={() => {
                  navigate('/admin');
                  setMobileMenuOpen(false);
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#252B25] hover:bg-[#F5F1E5]"
              >
                Business Admin Portal
              </button>}
              {demo && (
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
              )}
            </div>
          </div>
        </div>
      )}

      {!orderingSupported && (
        <p role="status" className="bg-[#F5F1E5] px-4 py-3 text-center text-xs text-[#1D472D]">
          Product information, prices and availability are illustrative. Online ordering and payment are unavailable; no transaction can be completed.
        </p>
      )}
      {cartError && <div role="alert" className="bg-[#FFF8E8] px-4 py-3 text-center text-sm text-[#6A4305]">{cartError} <button type="button" className="underline" onClick={refreshCart}>Try again</button></div>}
      <main className="flex-1"><StorefrontCartContext.Provider value={refreshCart}>{children}</StorefrontCartContext.Provider></main>

      {showFloatingCart && <FloatingCart key={pathname} headerBag={headerBagRef} />}

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid h-[var(--storefront-nav-height)] grid-cols-4 border-t border-[#E4E5DC] bg-white md:hidden"
      >
        {[
          { label: 'Home', icon: Home, to: '/' },
          { label: 'Shop', icon: Store, to: '/shop' },
          { label: 'Cart', icon: ShoppingBag, to: '/cart' },
          { label: 'Account', icon: User, to: '/account' },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
          const unavailableCart = item.to === '/cart' && !orderingSupported;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.to)}
              disabled={unavailableCart}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] ${
                unavailableCart ? 'cursor-not-allowed text-[#9A9C94]' : active ? 'font-semibold text-[#285B3B]' : 'text-[#6B6E63]'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              {item.to === '/cart' ? (
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" />
                  {cartCount !== null && cartCount > 0 && (
                    <span className="absolute -right-2 -top-1 rounded-full bg-[#C34740] px-1 text-[9px] leading-3 text-white">
                      {cartCount}
                    </span>
                  )}
                </span>
              ) : (
                <Icon className="h-[22px] w-[22px]" />
              )}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <footer className="mt-16 bg-[#1D472D] text-[#FFFEFA]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <BrandMark inverted />
              <p className="text-xs leading-relaxed text-[#DDE5D5]">
                Botanical haircare and natural beauty routines for African hair, with considered
                product discovery and a structured partner journey.
              </p>
              <p className="text-xs text-[#A4B07C]">
                19, Wilson Ijiekhuemen Street, Off Oba Ayoka Road, Iba Town, Ojo LGA, Lagos State, Nigeria
              </p>
              <p className="text-xs leading-relaxed text-[#DDE5D5]">
                <a className="hover:underline" href="tel:+2348180092300">+234 818 009 2300</a>
                {' · '}
                <a className="hover:underline" href="tel:+2348033261542">0803 326 1542</a>
              </p>
              <a className="text-xs text-[#DDE5D5] hover:underline" href="mailto:info@naturefield.com.ng">
                info@naturefield.com.ng
              </a>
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
                Social &amp; Policies
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#EDF2EA]">
                <li>
                  <a href="https://www.instagram.com/naturefieldproducts/" target="_blank" rel="noreferrer" className="hover:underline">
                    Instagram
                  </a>
                </li>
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
                {demo && <li>
                  <button type="button" onClick={() => navigate('/admin/auth')} className="hover:underline cursor-pointer">
                    Staff / Admin Console
                  </button>
                </li>}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A4B07C]">
                Newsletter
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#DDE5D5]">
                Newsletter sign-up is not connected yet. Your email will not be saved or sent.
              </p>
              {demo ? <form onSubmit={handleNewsletterSubmit} className="mt-3 flex gap-2">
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
              </form> : <p className="mt-3 text-xs text-[#DDE5D5]">Newsletter sign-up is not available yet.</p>}
              {demo && newsletterSaved && (
                <p className="mt-2 text-xs text-[#A4B07C]">
                  Sign-up is unavailable. Your email was not saved or sent.
                </p>
              )}
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-[#2E5D40] pt-6 text-xs text-[#BCC8BA] sm:flex-row sm:items-center sm:justify-between">
            <p>© New Nature Beauty Cosmetics Ltd 2021 - 2026 | All Rights Reserved</p>
            <a href="https://ducehost.com" target="_blank" rel="noreferrer" className="hover:text-white">
              Site by DuceHost
            </a>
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
              <button type="button" onClick={openCookieSettings} className="hover:text-white cursor-pointer">
                Cookie Settings
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Cookie consent banner — matches prototype's "Your privacy choices" */}
      {(!cookieConsent || showCookieManage) && (
        <div
          role="dialog"
          aria-label={showCookieManage ? 'Manage cookie preferences' : 'Cookie preferences'}
          aria-modal="true"
          className={`fixed inset-x-0 z-[55] bg-[#FFFEFA] border-t border-[#E4E5DC] shadow-[0_-4px_24px_rgb(0_0_0/.08)] ${showCookieManage ? 'inset-y-0 overflow-y-auto' : 'bottom-[var(--storefront-nav-height)] md:bottom-0'}`}
        >
          {showCookieManage ? (
            <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
              <h2 className="text-lg font-semibold text-[#1D472D]">Manage cookie preferences</h2>
              <p className="mt-2 text-sm text-[#5A6258] leading-relaxed">New Nature Beauty Cosmetics Ltd uses essential cookies to operate this site. With your permission we also use optional cookies to improve your experience.</p>
              <div className="mt-6 space-y-4">
                <div className="flex items-start justify-between gap-4 rounded-xl border border-[#E4E5DC] p-4">
                  <div>
                    <p className="text-sm font-medium text-[#252B25]">Essential cookies</p>
                    <p className="mt-0.5 text-xs text-[#5A6258]">Required to operate this site — login sessions, your shopping bag, and security. Always active.</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E8F2ED] px-3 py-1 text-xs font-medium text-[#285B3B]">Always on</span>
                </div>
                <div className="flex items-start justify-between gap-4 rounded-xl border border-[#E4E5DC] p-4">
                  <div>
                    <p className="text-sm font-medium text-[#252B25]">Analytics cookies</p>
                    <p className="mt-0.5 text-xs text-[#5A6258]">Help us understand which pages and products people find useful. No personal data is shared outside this site.</p>
                  </div>
                  <span className="shrink-0 text-xs text-[#5A6258]">Optional</span>
                </div>
              </div>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => saveCookieConsent('essential')} className="rounded-full border border-[#D1D5CC] px-6 py-2.5 text-sm font-medium text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer">
                  Essential only
                </button>
                <button type="button" onClick={() => saveCookieConsent('all')} className="rounded-full bg-[#1D472D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#152f1e] cursor-pointer">
                  Accept all
                </button>
              </div>
              <button type="button" onClick={() => setShowCookieManage(false)} className="mt-4 text-xs text-[#5A6258] hover:underline cursor-pointer">Back to banner</button>
            </div>
          ) : (
            <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[#252B25]">Your privacy choices</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6258]">
                    New Nature Beauty Cosmetics Ltd uses what is needed to run this shop. With your permission we also measure which buttons, links and shopping steps are used. Nothing optional is on unless you accept, and you can shop either way.{' '}
                    <button type="button" onClick={() => navigate('/policies/privacy')} className="underline text-[#285B3B] cursor-pointer">
                      Privacy and cookie policy
                    </button>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button type="button" onClick={() => saveCookieConsent('essential')} className="rounded-full border border-[#D1D5CC] px-5 py-2.5 text-sm font-medium text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer whitespace-nowrap">
                    Reject all
                  </button>
                  <button type="button" onClick={() => saveCookieConsent('all')} className="rounded-full bg-[#1D472D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#152f1e] cursor-pointer whitespace-nowrap">
                    Accept all
                  </button>
                  <button type="button" onClick={() => setShowCookieManage(true)} className="rounded-full border border-[#D1D5CC] px-5 py-2.5 text-sm font-medium text-[#252B25] hover:bg-[#F5F1E5] cursor-pointer whitespace-nowrap">
                    Manage preferences
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
