/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import { AppStateProvider, useAppState } from './app/AppStateContext';
import { matchRoutePattern, RouterProvider, useRouter } from './app/router';
import { DemoControlDrawer } from './components/DemoControlDrawer';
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
import {
  AdminApplicationsPage,
  AdminAuthPage,
  AdminCustomersPage,
  AdminDashboardPage,
  AdminDistributorsPage,
  AdminOrdersPage,
  AdminProductsPage,
} from './features/admin/AdminOpsPages';
import {
  AdminAuditHealthPage,
  AdminCashbackApprovalsPage,
  AdminCashbackLedgerPage,
  AdminCmsPage,
  AdminKycReviewPage,
  AdminReferralsPage,
  AdminSalesReportsPage,
  AdminUsersRolesPage,
} from './features/admin/AdminGovernancePages';
import { CartPage, CheckoutPage, OrderConfirmationPage } from './features/commerce/CheckoutPages';
import { ProductDetailPage, SearchPage, ShopCataloguePage } from './features/commerce/ShopPages';
import {
  CustomerAddressesPage,
  CustomerAuthPage,
  CustomerOrderDetailPage,
  CustomerOrdersPage,
  CustomerOverviewPage,
  CustomerProfilePage,
  PasswordRecoveryPage,
} from './features/customer/CustomerPages';
import {
  DistributorApplicationStatusPage,
  DistributorAuthPage,
  DistributorCashbackHistoryPage,
  DistributorCashbackPage,
  DistributorKycPage,
  DistributorOrderDetailPage,
  DistributorOrdersPage,
  DistributorOverviewPage,
  DistributorProfilePage,
  DistributorReferralDetailPage,
  DistributorReferralsPage,
  DistributorSupportPage,
} from './features/distributor/DistributorPages';
import {
  BulkCartXPage,
  BulkOrdersXPage,
  DistributorActivityReportsXPage,
  ResourcesXPage,
  WholesaleProductXPage,
  WholesaleRulesXPage,
  WholesaleShopXPage,
} from './features/extensions/ExtensionsPages';
import { HomePage } from './features/public/HomePage';
import {
  AboutPage,
  ArticleDetailPage,
  BlogPage,
  ContactPage,
  DistributorApplicationPage,
  DistributorFaqPage,
  DistributorHowItWorksPage,
  DistributorOpportunityPage,
  HelpPage,
  PolicyPage,
} from './features/public/PublicPages';
import { ScreenMapPage } from './features/public/ScreenMapPage';
import {
  AdminPortalLayout,
  CustomerPortalLayout,
  DistributorPortalLayout,
  ExtensionsLayout,
} from './layouts/PortalLayouts';
import { PublicCommerceLayout } from './layouts/PublicCommerceLayout';

interface StaticRouteEntry {
  path: string;
  render: () => React.ReactNode;
}

const PUBLIC_AND_COMMERCE_ROUTES: StaticRouteEntry[] = [
  { path: '/', render: () => <HomePage /> },
  { path: '/about', render: () => <AboutPage /> },
  { path: '/contact', render: () => <ContactPage /> },
  { path: '/help', render: () => <HelpPage /> },
  { path: '/distributors', render: () => <DistributorOpportunityPage /> },
  { path: '/distributors/how-it-works', render: () => <DistributorHowItWorksPage /> },
  { path: '/distributors/faq', render: () => <DistributorFaqPage /> },
  { path: '/distributors/apply', render: () => <DistributorApplicationPage /> },
  { path: '/learn', render: () => <BlogPage /> },
  {
    path: '/policies/shipping',
    render: () => (
      <PolicyPage
        screenId="SC-011"
        title="Shipping & Delivery Policy"
        intro="Delivery coverage, hub pickup options, and dispatch timelines for retail and partner orders."
        sections={[
          {
            heading: '1. Delivery Coverage & Channels',
            body: 'Nationwide courier dispatch across Nigerian states and optional Lagos Hub Pickup. Delivery zones, transit estimates, and carrier schedules are confirmed during checkout.',
          },
          {
            heading: '2. Delivery Rates & Handling',
            body: 'Shipping calculations are based on delivery location and order volume. Final applicable shipping fees are confirmed before payment authorization.',
          },
          {
            heading: '3. Dispatch Windows & Tracking',
            body: 'Verified orders are queued for fulfillment during business operating hours. Customers and distributors receive tracking references and live status updates within their order history.',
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
        intro="Guidelines for returns, damaged goods inspection, and refund processing."
        sections={[
          {
            heading: '1. Return Eligibility Window',
            body: 'Unopened cosmetic products with intact original tamper seals, or items confirmed damaged upon delivery, may be submitted for customer care review within our standard return window.',
          },
          {
            heading: '2. Refund Processing & Order Adjustments',
            body: 'Approved refunds are issued to the original verified payment channel following physical inspection. Where an order involved partner attribution, corresponding commission records are automatically adjusted.',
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
        intro="Information regarding customer account data, security, and document retention under Nigerian Data Protection regulations."
        sections={[
          {
            heading: '1. Personal & Order Information',
            body: 'Customer contact details, delivery addresses, and purchase histories are collected exclusively to process transactions, manage customer care inquiries, and maintain account integrity.',
          },
          {
            heading: '2. Partner Verification & Compliance Records',
            body: 'Distributor identity and business registration files are retained in encrypted, restricted object storage accessible exclusively to authorized compliance reviewers. Access is strictly audited.',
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
        intro="Commercial operating terms governing storefront orders and distributor partnerships."
        sections={[
          {
            heading: '1. Retail Orders & Server Pricing',
            body: 'All catalogue listings, pricing, and taxes are subject to authoritative server confirmation upon final order submission.',
          },
          {
            heading: '2. Distributor Programme & Conditional Cashback',
            body: 'Submission of a distributor application does not guarantee approval. Estimated cashback amounts remain non-withdrawable until order fulfilment confirmation and Finance approval under the active versioned programme policy.',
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
  const { pathname, navigate } = useRouter();
  const { demoSession } = useAppState();
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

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
    return (
      <CustomerPortalLayout>
        <CustomerAuthPage />
      </CustomerPortalLayout>
    );
  }
  if (cleanPath === '/account/recover-password') {
    return (
      <CustomerPortalLayout>
        <PasswordRecoveryPage />
      </CustomerPortalLayout>
    );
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
    return (
      <DistributorPortalLayout>
        <DistributorAuthPage />
      </DistributorPortalLayout>
    );
  }
  if (cleanPath === '/distributor/application-status') {
    return (
      <DistributorPortalLayout>
        <DistributorApplicationStatusPage />
      </DistributorPortalLayout>
    );
  }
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
    return (
      <AdminPortalLayout>
        <AdminAuthPage />
      </AdminPortalLayout>
    );
  }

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
          <Button variant="outline" onClick={() => navigate('/screen-map')}>
            Open 60-Screen Register
          </Button>
        </div>
      </div>
    </PublicCommerceLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RouterProvider>
        <AppStateProvider>
          <RouteView />
          <DemoControlDrawer />
          <ToastHost />
        </AppStateProvider>
      </RouterProvider>
    </ErrorBoundary>
  );
}
