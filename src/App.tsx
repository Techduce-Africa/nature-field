/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense } from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import { AppStateProvider, useAppState } from './app/AppStateContext';
import { isDeveloperPreview, matchRoutePattern, RouterProvider, useRouter } from './app/router';
import { DemoControlDrawer } from './components/DemoControlDrawer';
import { DeveloperPreview } from './features/developer/DeveloperPreview';
import { findInspectionScreen, previewPersona } from './features/developer/screens';
import { ErrorBoundary, RoleGuard } from './components/shared';
import { Button, ToastHost } from './components/ui';
import {
  canAccessAdminPortal,
  canAccessCustomerPortal,
  canAccessDistributorPortal,
  canApproveCashback,
  canManageCatalogueOrCms,
  canManageOrders,
  canManageUsersRoles,
  canReviewApplications,
  canReviewKyc,
} from './domain/permissions';
import { adminConsolePaths, isCustomerPath, isDistributorPath } from './features/console/paths';
const AdminConsole = lazy(() => import('./features/console/AdminConsole').then((module) => ({ default: module.AdminConsole })));
const DistributorCentre = lazy(() => import('./features/console/DistributorCentre').then((module) => ({ default: module.DistributorCentre })));
const CustomerPortal = lazy(() => import('./features/console/CustomerPortal').then((module) => ({ default: module.CustomerPortal })));
const ConnectedStorefront = lazy(() => import('./features/console/CustomerPortal').then((module) => ({ default: module.ConnectedStorefront })));
const AdminApplicationsPage = lazy(() => import('./features/admin/AdminOpsPages').then((module) => ({ default: module.AdminApplicationsPage })));
const AdminCustomersPage = lazy(() => import('./features/admin/AdminOpsPages').then((module) => ({ default: module.AdminCustomersPage })));
const AdminDashboardPage = lazy(() => import('./features/admin/AdminOpsPages').then((module) => ({ default: module.AdminDashboardPage })));
const AdminDistributorsPage = lazy(() => import('./features/admin/AdminOpsPages').then((module) => ({ default: module.AdminDistributorsPage })));
const AdminOrdersPage = lazy(() => import('./features/admin/AdminOpsPages').then((module) => ({ default: module.AdminOrdersPage })));
const AdminProductsPage = lazy(() => import('./features/admin/AdminOpsPages').then((module) => ({ default: module.AdminProductsPage })));
const AdminAuditHealthPage = lazy(() => import('./features/admin/AdminGovernancePages').then((module) => ({ default: module.AdminAuditHealthPage })));
const AdminCashbackApprovalsPage = lazy(() => import('./features/admin/AdminGovernancePages').then((module) => ({ default: module.AdminCashbackApprovalsPage })));
const AdminCashbackLedgerPage = lazy(() => import('./features/admin/AdminGovernancePages').then((module) => ({ default: module.AdminCashbackLedgerPage })));
const AdminCmsPage = lazy(() => import('./features/admin/AdminGovernancePages').then((module) => ({ default: module.AdminCmsPage })));
const AdminKycReviewPage = lazy(() => import('./features/admin/AdminGovernancePages').then((module) => ({ default: module.AdminKycReviewPage })));
const AdminReferralsPage = lazy(() => import('./features/admin/AdminGovernancePages').then((module) => ({ default: module.AdminReferralsPage })));
const AdminSalesReportsPage = lazy(() => import('./features/admin/AdminGovernancePages').then((module) => ({ default: module.AdminSalesReportsPage })));
const AdminUsersRolesPage = lazy(() => import('./features/admin/AdminGovernancePages').then((module) => ({ default: module.AdminUsersRolesPage })));
const CartPage = lazy(() => import('./features/commerce/CheckoutPages').then((module) => ({ default: module.CartPage })));
const CheckoutPage = lazy(() => import('./features/commerce/CheckoutPages').then((module) => ({ default: module.CheckoutPage })));
const OrderConfirmationPage = lazy(() => import('./features/commerce/CheckoutPages').then((module) => ({ default: module.OrderConfirmationPage })));
const ProductDetailPage = lazy(() => import('./features/commerce/ShopPages').then((module) => ({ default: module.ProductDetailPage })));
const SearchPage = lazy(() => import('./features/commerce/ShopPages').then((module) => ({ default: module.SearchPage })));
const ShopCataloguePage = lazy(() => import('./features/commerce/ShopPages').then((module) => ({ default: module.ShopCataloguePage })));
const CustomerAddressesPage = lazy(() => import('./features/customer/CustomerPages').then((module) => ({ default: module.CustomerAddressesPage })));
const CustomerOrderDetailPage = lazy(() => import('./features/customer/CustomerPages').then((module) => ({ default: module.CustomerOrderDetailPage })));
const CustomerOrdersPage = lazy(() => import('./features/customer/CustomerPages').then((module) => ({ default: module.CustomerOrdersPage })));
const CustomerOverviewPage = lazy(() => import('./features/customer/CustomerPages').then((module) => ({ default: module.CustomerOverviewPage })));
const CustomerProfilePage = lazy(() => import('./features/customer/CustomerPages').then((module) => ({ default: module.CustomerProfilePage })));
const DistributorApplicationStatusPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorApplicationStatusPage })));
const DistributorCashbackHistoryPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorCashbackHistoryPage })));
const DistributorCashbackPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorCashbackPage })));
const DistributorKycPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorKycPage })));
const DistributorOrderDetailPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorOrderDetailPage })));
const DistributorOrdersPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorOrdersPage })));
const DistributorOverviewPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorOverviewPage })));
const DistributorProfilePage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorProfilePage })));
const DistributorReferralDetailPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorReferralDetailPage })));
const DistributorReferralsPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorReferralsPage })));
const DistributorSupportPage = lazy(() => import('./features/distributor/DistributorPages').then((module) => ({ default: module.DistributorSupportPage })));
const BulkCartXPage = lazy(() => import('./features/extensions/ExtensionsPages').then((module) => ({ default: module.BulkCartXPage })));
const BulkOrdersXPage = lazy(() => import('./features/extensions/ExtensionsPages').then((module) => ({ default: module.BulkOrdersXPage })));
const DistributorActivityReportsXPage = lazy(() => import('./features/extensions/ExtensionsPages').then((module) => ({ default: module.DistributorActivityReportsXPage })));
const ResourcesXPage = lazy(() => import('./features/extensions/ExtensionsPages').then((module) => ({ default: module.ResourcesXPage })));
const WholesaleProductXPage = lazy(() => import('./features/extensions/ExtensionsPages').then((module) => ({ default: module.WholesaleProductXPage })));
const WholesaleRulesXPage = lazy(() => import('./features/extensions/ExtensionsPages').then((module) => ({ default: module.WholesaleRulesXPage })));
const WholesaleShopXPage = lazy(() => import('./features/extensions/ExtensionsPages').then((module) => ({ default: module.WholesaleShopXPage })));
const GetStartedPage = lazy(() => import('./features/public/GetStartedPage').then((module) => ({ default: module.GetStartedPage })));
const HomePage = lazy(() => import('./features/public/HomePage').then((module) => ({ default: module.HomePage })));
const AboutPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.AboutPage })));
const ArticleDetailPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.ArticleDetailPage })));
const BlogPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.BlogPage })));
const CmsPageRoute = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.CmsPageRoute })));
const ContactPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.ContactPage })));
const DistributorApplicationPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.DistributorApplicationPage })));
const ConnectedDistributorApplication = lazy(() => import('./features/public/ConnectedDistributorApplication').then((module) => ({ default: module.ConnectedDistributorApplication })));
const DistributorFaqPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.DistributorFaqPage })));
const DistributorOpportunityPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.DistributorOpportunityPage })));
const HelpPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.HelpPage })));
const LegacyDistributorHowItWorksRedirect = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.LegacyDistributorHowItWorksRedirect })));
const PolicyPage = lazy(() => import('./features/public/PublicPages').then((module) => ({ default: module.PolicyPage })));
const ScreenMapPage = lazy(() => import('./features/public/ScreenMapPage').then((module) => ({ default: module.ScreenMapPage })));
import {
  AdminPortalLayout,
  CustomerPortalLayout,
  DistributorPortalLayout,
  ExtensionsLayout,
} from './layouts/PortalLayouts';
import { PublicCommerceLayout } from './layouts/PublicCommerceLayout';
const AccessPage = lazy(() => import('./features/auth/AccessPages').then((module) => ({ default: module.AccessPage })));
const AccessRedirect = lazy(() => import('./features/auth/AccessPages').then((module) => ({ default: module.AccessRedirect })));
const FoundationPanel = lazy(() => import('./features/admin/FoundationPanel').then((module) => ({ default: module.FoundationPanel })));

declare const __NF_CONNECTED__: boolean;
declare const __NF_DEMO__: boolean;
declare const __NF_INSPECTOR__: boolean;

interface StaticRouteEntry {
  path: string;
  render: () => React.ReactNode;
}

function ServiceUnavailable({ title, message }: { title: string; message: string }) {
  const { navigate } = useRouter();
  return (
    <PublicCommerceLayout>
      <div className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <h1 className="font-editorial text-3xl font-semibold text-[#1D472D]">{title}</h1>
        <p role="status" className="text-sm text-[#5A6258]">{message}</p>
        <Button onClick={() => navigate('/')}>Return to storefront</Button>
      </div>
    </PublicCommerceLayout>
  );
}

function usePublicPageMeta(pathname: string) {
  React.useEffect(() => {
    const metadata: Record<string, { title: string; description: string }> = {
      '/': {
        title: 'Nature Field | Botanical Haircare for Natural and Treated Hair',
        description: 'Discover Nature Field botanical haircare and explore care for natural and treated hair.',
      },
      '/about': {
        title: 'About Nature Field | Nigerian Botanical Haircare',
        description: 'Learn about Nature Field, New Nature Beauty Cosmetics Ltd and its approach to African hair care.',
      },
      '/contact': {
        title: 'Contact Nature Field',
        description: 'Contact Nature Field for product, order and distributor support.',
      },
      '/shop': {
        title: 'Nature Field Shop | Botanical Haircare Products',
        description: 'Browse Nature Field haircare products for natural and treated hair.',
      },
      '/search': {
        title: 'Search Nature Field Products and Guides',
        description: 'Search Nature Field products and hair care guides.',
      },
      '/learn': {
        title: 'Nature Field Haircare Journal',
        description: 'Read practical haircare guides and botanical hair care education.',
      },
      '/distributors': {
        title: 'Become a Nature Field Distributor',
        description: 'Learn about the Nature Field distributor opportunity and onboarding process.',
      },
    };
    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    const category = cleanPath.match(/^\/shop\/category\/(.+)$/);
    const product = cleanPath.match(/^\/product\/(.+)$/);
    const article = cleanPath.match(/^\/learn\/(.+)$/);
    const meta = category
      ? {
          title: `${decodeURIComponent(category[1])} | Nature Field Shop`,
          description: `Browse Nature Field ${decodeURIComponent(category[1]).toLowerCase()} hair care products.`,
        }
      : product
        ? {
            title: `${decodeURIComponent(product[1]).replace(/-/g, ' ')} | Nature Field`,
            description: 'View Nature Field product information, options and approved care guidance.',
          }
        : article
          ? {
              title: `${decodeURIComponent(article[1]).replace(/-/g, ' ')} | Nature Field Journal`,
              description: 'Read a Nature Field haircare guide.',
            }
          : metadata[cleanPath] ?? {
              title: 'Nature Field',
              description: 'Botanical haircare for natural and treated African hair.',
            };

    document.title = meta.title;
    const setMeta = (name: string, content: string) => {
      let element = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute('name', name);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };
    const setProperty = (property: string, content: string) => {
      let element = document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute('property', property);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };
    setMeta('description', meta.description);
    setProperty('og:title', meta.title);
    setProperty('og:description', meta.description);
    setProperty('og:type', 'website');
    setProperty('og:image', `https://naturefield.com.ng/assets/revamp/nf-source-1.jpg`);
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:image', `https://naturefield.com.ng/assets/revamp/nf-source-1.jpg`);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `https://naturefield.com.ng${cleanPath}`);
  }, [pathname]);
}

const PUBLIC_AND_COMMERCE_ROUTES: StaticRouteEntry[] = [
  { path: '/', render: () => <HomePage /> },
  { path: '/get-started', render: () => <GetStartedPage /> },
  { path: '/about', render: () => <AboutPage /> },
  { path: '/contact', render: () => <ContactPage /> },
  { path: '/help', render: () => <HelpPage /> },
  { path: '/distributors', render: () => <DistributorOpportunityPage /> },
  { path: '/distributors/how-it-works', render: () => <LegacyDistributorHowItWorksRedirect /> },
  { path: '/distributors/faq', render: () => <DistributorFaqPage /> },
  { path: '/distributors/apply', render: () => <DistributorApplicationPage /> },
  { path: '/learn', render: () => <BlogPage /> },
  {
    path: '/policies/shipping',
    render: () => (
      <PolicyPage
        screenId="SC-011"
        title="Shipping & Delivery Policy"
        intro="Approved delivery coverage, methods, fees and timelines will be published here."
        sections={[
          {
            heading: '1. Delivery Coverage & Channels',
            body: 'Final coverage, courier methods and any pickup locations require operational approval. No delivery promise is confirmed until the approved policy is effective.',
          },
          {
            heading: '2. Delivery Rates & Handling',
            body: 'No delivery fee or free-shipping threshold is confirmed by this prototype. Eligible charges are calculated only by an authoritative service.',
          },
          {
            heading: '3. Dispatch Windows & Tracking',
            body: 'Verified dispatch and tracking procedures are not connected. No fulfilment or tracking commitment is live in this experience.',
          },
        ]}
      />
    ),
  },
  {
    path: '/policies/returns',
    render: () => (
      <PolicyPage
        screenId="SC-012"
        title="Returns & Refunds Policy"
        intro="Approved return eligibility and refund procedures require client and legal confirmation."
        sections={[
          {
            heading: '1. Return Eligibility Window',
            body: 'No standard return window or eligibility rule is confirmed in this prototype. The final policy will state sealed, opened, damaged and other cases separately.',
          },
          {
            heading: '2. Refund Processing & Order Adjustments',
            body: 'Refund and compensation procedures require approved operational and payment controls. No refund or cashback adjustment is implied by the local demo.',
          },
        ]}
      />
    ),
  },
  {
    path: '/policies/privacy',
    render: () => (
      <PolicyPage
        screenId="SC-013"
        title="Privacy Notice & Data Protection"
        intro="Final privacy, retention and rights procedures require legal and operational approval."
        sections={[
          {
            heading: '1. Personal & Order Information',
            body: 'The final notice will identify approved categories, lawful purposes, retention periods and customer rights. This prototype does not represent a live data collection programme.',
          },
          {
            heading: '2. Partner Verification & Compliance Records',
            body: 'Private verification records require approved storage, access and retention controls. No live private document vault or compliance decision is connected.',
          },
        ]}
      />
    ),
  },
  {
    path: '/policies/terms',
    render: () => (
      <PolicyPage
        screenId="SC-014"
        title="Terms & Conditions"
        intro="Approved commercial terms are required before launch."
        sections={[
          {
            heading: '1. Retail Orders & Server Pricing',
            body: 'Catalogue, pricing, tax and delivery totals require authoritative server confirmation before any live purchase.',
          },
          {
            heading: '2. Distributor Programme & Conditional Cashback',
            body: 'Application submission does not guarantee approval. Programme eligibility, rewards and payout rules remain unconfigured until independently approved.',
          },
        ]}
      />
    ),
  },
  { path: '/shop', render: () => <ShopCataloguePage /> },
  { path: '/search', render: () => <SearchPage /> },
  { path: '/cart', render: () => <CartPage /> },
  { path: '/checkout', render: () => <CheckoutPage /> },
  { path: '/screen-map', render: () => <ScreenMapPage /> },
];

function RouteView() {
  const { pathname, search, navigate } = useRouter();
  const { demoSession, simulation } = useAppState();
  const demo = __NF_DEMO__ || (__NF_INSPECTOR__ && simulation);
  usePublicPageMeta(pathname);
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const cleanPath = normalized === '/admin/dashboard' ? '/admin'
    : normalized === '/customer/dashboard' ? '/account'
    : normalized === '/distributor/dashboard' ? '/distributor'
    : normalized;

  if (__NF_CONNECTED__ && (cleanPath === '/distributors/apply' || cleanPath === '/distributor/application-status')) {
    return <PublicCommerceLayout><ConnectedDistributorApplication key={cleanPath} status={cleanPath === '/distributor/application-status'} /></PublicCommerceLayout>;
  }

  if (__NF_CONNECTED__ && (cleanPath === '/cart' || cleanPath === '/checkout')) return <CustomerPortal path="/account/cart" />;
  if (__NF_CONNECTED__ && (cleanPath === '/shop' || cleanPath === '/search' || /^\/product\/[^/]+$/.test(cleanPath) || /^\/shop\/category\/[^/]+$/.test(cleanPath))) {
    return <PublicCommerceLayout><ConnectedStorefront key={cleanPath} slug={matchRoutePattern('/product/:slug', cleanPath)?.slug} category={matchRoutePattern('/shop/category/:slug', cleanPath)?.slug} /></PublicCommerceLayout>;
  }

  if (!demo) {
    if (cleanPath === '/cart' || cleanPath === '/checkout' || matchRoutePattern('/checkout/confirmation/:ref', cleanPath)) {
      return <ServiceUnavailable title="Shopping is unavailable" message="Ordering and payment are not connected. No order has been placed." />;
    }
    if (cleanPath === '/distributor/application-status') {
      return <ServiceUnavailable title="Distributor applications are unavailable" message="Applications and status checks are not connected. No application has been submitted." />;
    }
    if (cleanPath === '/screen-map' || cleanPath === '/extensions' || cleanPath.startsWith('/extensions/')) {
      return <ServiceUnavailable title="Page unavailable" message="This experience is not available in this environment." />;
    }
  }

  // Experience A & B — Public Website + Ecommerce Storefront
  const publicStatic = PUBLIC_AND_COMMERCE_ROUTES.find((r) => r.path === cleanPath);
  if (publicStatic) {
    return <PublicCommerceLayout>{publicStatic.render()}</PublicCommerceLayout>;
  }

  const articleMatch = matchRoutePattern('/learn/:slug', cleanPath);
  if (articleMatch) {
    return (
      <PublicCommerceLayout>
        <ArticleDetailPage slug={articleMatch.slug} />
      </PublicCommerceLayout>
    );
  }

  const cmsPageMatch = matchRoutePattern('/pages/:slug', cleanPath);
  if (cmsPageMatch) {
    return (
      <PublicCommerceLayout>
        <CmsPageRoute slug={cmsPageMatch.slug} />
      </PublicCommerceLayout>
    );
  }

  const categoryMatch = matchRoutePattern('/shop/category/:slug', cleanPath);
  if (categoryMatch) {
    return (
      <PublicCommerceLayout>
        <ShopCataloguePage initialCategory={categoryMatch.slug} />
      </PublicCommerceLayout>
    );
  }

  const productMatch = matchRoutePattern('/product/:slug', cleanPath);
  if (productMatch) {
    return (
      <PublicCommerceLayout>
        <ProductDetailPage slug={productMatch.slug} />
      </PublicCommerceLayout>
    );
  }

  const confirmMatch = matchRoutePattern('/checkout/confirmation/:ref', cleanPath);
  if (confirmMatch) {
    return (
      <PublicCommerceLayout>
        <OrderConfirmationPage reference={confirmMatch.ref} />
      </PublicCommerceLayout>
    );
  }

  // Experience C — Customer Account Portal (SC-022 to SC-028)
  if (cleanPath === '/account/auth') {
    const view = new URLSearchParams(search).get('view');
    return <AccessPage portal="customer" view={view === 'register' || view === 'verify' ? view : 'signin'} />;
  }
  if (cleanPath === '/account/recover-password') {
    return <AccessPage portal="customer" view={new URLSearchParams(search).get('view') === 'reset' ? 'reset' : 'forgot'} />;
  }
  if (__NF_CONNECTED__ && isCustomerPath(cleanPath)) {
    return <CustomerPortal path={cleanPath} />;
  }
  const customerProtectedRoutes: StaticRouteEntry[] = [
    { path: '/account', render: () => <CustomerOverviewPage /> },
    { path: '/account/orders', render: () => <CustomerOrdersPage /> },
    { path: '/account/profile', render: () => <CustomerProfilePage /> },
    { path: '/account/addresses', render: () => <CustomerAddressesPage /> },
  ];
  const customerStatic = customerProtectedRoutes.find((r) => r.path === cleanPath);
  const custOrderMatch = matchRoutePattern('/account/orders/:ref', cleanPath);
  if (customerStatic || custOrderMatch) {
    if (!demo || !canAccessCustomerPortal(demoSession)) {
      return <AccessRedirect portal="customer" destination={cleanPath + search} />;
    }
    return (
      <CustomerPortalLayout>
        <RoleGuard portal="customer" allow={canAccessCustomerPortal(demoSession)}>
          {customerStatic ? (
            customerStatic.render()
          ) : (
            <CustomerOrderDetailPage reference={custOrderMatch!.ref} />
          )}
        </RoleGuard>
      </CustomerPortalLayout>
    );
  }

  // Experience D — Baseline Distributor Centre
  if (cleanPath === '/distributor/auth') {
    const view = new URLSearchParams(search).get('view');
    return <AccessPage portal="distributor" view={view === 'forgot' || view === 'reset' || view === 'invite' ? view : 'signin'} />;
  }
  if (cleanPath === '/distributor/application-status') {
    return (
      <DistributorPortalLayout>
        <DistributorApplicationStatusPage />
      </DistributorPortalLayout>
    );
  }
  if (__NF_CONNECTED__ && isDistributorPath(cleanPath)) return <DistributorCentre path={cleanPath} />;
  const distributorProtectedRoutes: StaticRouteEntry[] = [
    { path: '/distributor', render: () => <DistributorOverviewPage /> },
    { path: '/distributor/orders', render: () => <DistributorOrdersPage /> },
    { path: '/distributor/referrals', render: () => <DistributorReferralsPage /> },
    { path: '/distributor/cashback', render: () => <DistributorCashbackPage /> },
    { path: '/distributor/cashback/history', render: () => <DistributorCashbackHistoryPage /> },
    { path: '/distributor/kyc', render: () => <DistributorKycPage /> },
    { path: '/distributor/profile', render: () => <DistributorProfilePage /> },
    { path: '/distributor/support', render: () => <DistributorSupportPage /> },
  ];
  const distStatic = distributorProtectedRoutes.find((r) => r.path === cleanPath);
  const distOrderMatch = matchRoutePattern('/distributor/orders/:ref', cleanPath);
  const distRefMatch = matchRoutePattern('/distributor/referrals/:id', cleanPath);
  if (distStatic || distOrderMatch || distRefMatch) {
    if (!demo || !canAccessDistributorPortal(demoSession)) {
      return <AccessRedirect portal="distributor" destination={cleanPath + search} />;
    }
    return (
      <DistributorPortalLayout>
        <RoleGuard portal="distributor" allow={canAccessDistributorPortal(demoSession)}>
          {distStatic ? (
            distStatic.render()
          ) : distOrderMatch ? (
            <DistributorOrderDetailPage reference={distOrderMatch.ref} />
          ) : (
            <DistributorReferralDetailPage id={distRefMatch!.id} />
          )}
        </RoleGuard>
      </DistributorPortalLayout>
    );
  }

  // Experience E — Baseline Business Administration (Role + Duty-Separation Guarded)
  if (cleanPath === '/admin/auth') {
    const view = new URLSearchParams(search).get('view');
    return <AccessPage portal="admin" view={view === 'forgot' || view === 'reset' || view === 'invite' ? view : 'signin'} />;
  }
  if (cleanPath === '/admin/foundation') {
    if (!__NF_CONNECTED__) return <AccessPage portal="admin" />;
    return (
      <div className="min-h-screen bg-[#F7F7F3] p-4 sm:p-8">
        <main className="mx-auto max-w-6xl"><FoundationPanel /></main>
      </div>
    );
  }
  if (__NF_CONNECTED__ && adminConsolePaths.includes(cleanPath)) return <AdminConsole path={cleanPath} />;

  const adminRouteMap: Record<string, () => React.ReactNode> = {
    '/admin': () => <AdminDashboardPage />,
    '/admin/orders': () => (
      <RoleGuard
        portal="admin"
        allow={canManageOrders(demoSession.role)}
        restrictedTitle="Orders Management Restricted"
        restrictedMessage="Only Operations / Customer Care Staff and Administrators can inspect payment verification and transition fulfilment states."
      >
        <AdminOrdersPage />
      </RoleGuard>
    ),
    '/admin/products': () => (
      <RoleGuard
        portal="admin"
        allow={canManageCatalogueOrCms(demoSession.role)}
        restrictedTitle="Catalogue Management Restricted"
        restrictedMessage="Only Operations / Catalogue Staff and Administrators can publish products or adjust SKU stock/prices."
      >
        <AdminProductsPage />
      </RoleGuard>
    ),
    '/admin/customers': () => <AdminCustomersPage />,
    '/admin/applications': () => (
      <RoleGuard
        portal="admin"
        allow={canReviewApplications(demoSession.role)}
        restrictedTitle="Applications Queue Restricted"
        restrictedMessage="Onboarding application reviews require Operations, Compliance/KYC Reviewer, or Administrator permissions."
      >
        <AdminApplicationsPage />
      </RoleGuard>
    ),
    '/admin/distributors': () => (
      <RoleGuard
        portal="admin"
        allow={canReviewApplications(demoSession.role)}
        restrictedTitle="Distributor Directory Controls Restricted"
        restrictedMessage="Partner account activations and suspensions require Operations, Compliance Reviewer, or Administrator permissions."
      >
        <AdminDistributorsPage />
      </RoleGuard>
    ),
    '/admin/referrals': () => <AdminReferralsPage />,
    '/admin/cashback-ledger': () => <AdminCashbackLedgerPage />,
    '/admin/cashback-approvals': () => (
      <RoleGuard
        portal="admin"
        allow={canApproveCashback(demoSession.role)}
        restrictedTitle="Finance Reviewer Duty Separation Enforced"
        restrictedMessage="Cashback approvals and refund reversals are segregated strictly to Finance Reviewer and Administrator accounts."
      >
        <AdminCashbackApprovalsPage />
      </RoleGuard>
    ),
    '/admin/kyc-review': () => (
      <RoleGuard
        portal="admin"
        allow={canReviewKyc(demoSession.role)}
        restrictedTitle="Restricted KYC Vault Separation Enforced"
        restrictedMessage="Protected identity and business compliance records are accessible strictly to authorized KYC Reviewers and Administrators."
      >
        <AdminKycReviewPage />
      </RoleGuard>
    ),
    '/admin/reports': () => <AdminSalesReportsPage />,
    '/admin/cms': () => (
      <RoleGuard
        portal="admin"
        allow={canManageCatalogueOrCms(demoSession.role)}
        restrictedTitle="CMS Publishing Restricted"
        restrictedMessage="Brand copy and legal policy updates require Operations / Catalogue or Administrator permissions."
      >
        <AdminCmsPage />
      </RoleGuard>
    ),
    '/admin/users-roles': () => (
      <RoleGuard
        portal="admin"
        allow={canManageUsersRoles(demoSession.role)}
        restrictedTitle="Privileged Admin Access Required"
        restrictedMessage="Inviting internal staff and managing role assignments is restricted exclusively to Administrators."
      >
        <AdminUsersRolesPage />
      </RoleGuard>
    ),
    '/admin/audit': () => <AdminAuditHealthPage />,
  };

  if (cleanPath in adminRouteMap) {
    if (!demo) {
      return <AccessPage portal="admin" view="console" />;
    }
    if (!canAccessAdminPortal(demoSession)) {
      return <AccessRedirect portal="admin" destination={cleanPath + search} />;
    }
    return (
      <AdminPortalLayout>
        <RoleGuard portal="admin" allow={canAccessAdminPortal(demoSession)}>
          {adminRouteMap[cleanPath]()}
        </RoleGuard>
      </AdminPortalLayout>
    );
  }

  // Segregated Optional Extensions (X): SC-031, SC-032, SC-033, SC-041, SC-050, SC-051, SC-057
  const extensionRoutes: StaticRouteEntry[] = [
    { path: '/extensions/wholesale-shop', render: () => <WholesaleShopXPage /> },
    { path: '/extensions/bulk-cart', render: () => <BulkCartXPage /> },
    { path: '/extensions/resources', render: () => <ResourcesXPage /> },
    { path: '/extensions/wholesale-rules', render: () => <WholesaleRulesXPage /> },
    { path: '/extensions/bulk-orders', render: () => <BulkOrdersXPage /> },
    {
      path: '/extensions/distributor-reports',
      render: () => <DistributorActivityReportsXPage />,
    },
  ];
  const extStatic = extensionRoutes.find((r) => r.path === cleanPath);
  if (extStatic) {
    return <ExtensionsLayout>{extStatic.render()}</ExtensionsLayout>;
  }
  const wholesaleProdMatch = matchRoutePattern('/extensions/wholesale-product/:id', cleanPath);
  if (wholesaleProdMatch) {
    return (
      <ExtensionsLayout>
        <WholesaleProductXPage id={wholesaleProdMatch.id} />
      </ExtensionsLayout>
    );
  }

  // Fallback recovery route
  return (
    <PublicCommerceLayout>
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F1E5] text-[#285B3B]">
          <Compass className="w-7 h-7" />
        </div>
        <h1 className="font-editorial text-3xl font-semibold text-[#1D472D]">
          Page Not Found
        </h1>
        <p className="text-sm text-[#5A6258]">
          The route <span className="font-mono">{cleanPath}</span> does not match an active Nature
          Field screen.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button onClick={() => navigate('/')}>
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Homepage</span>
          </Button>
          {__NF_DEMO__ && (
            <Button variant="outline" onClick={() => navigate('/screen-map')}>
              Open 60-Screen Register
            </Button>
          )}
        </div>
      </div>
    </PublicCommerceLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RouterProvider>
        <ApplicationState />
      </RouterProvider>
    </ErrorBoundary>
  );
}

function ApplicationState() {
  const { pathname, search, hash } = useRouter();
  const preview = __NF_INSPECTOR__ && isDeveloperPreview(search);
  const initialPersona = __NF_INSPECTOR__ && preview
    ? previewPersona(findInspectionScreen(pathname.replace(/\/+$/, '') || '/', hash)?.portal) : undefined;
  return (
    <AppStateProvider key={preview ? initialPersona ?? 'preview' : 'application'} preview={preview} initialPersona={initialPersona}>
      <Suspense fallback={<main className="flex min-h-[50vh] items-center justify-center px-4"><p role="status" aria-live="polite" className="text-sm text-[#5A6258]">Loading this Nature Field page…</p></main>}>
        <RouteView />
      </Suspense>
      {__NF_INSPECTOR__ && preview && <DeveloperPreview />}
      {__NF_DEMO__ && <ApplicationDemoControls />}
      <ToastHost />
    </AppStateProvider>
  );
}

function ApplicationDemoControls() {
  const { pathname } = useRouter();
  if (pathname === '/account/auth' || pathname === '/account/recover-password' ||
      pathname === '/distributor/auth' || pathname === '/admin/auth' ||
      (__NF_CONNECTED__ && pathname.startsWith('/admin'))) return null;
  return <DemoControlDrawer />;
}
