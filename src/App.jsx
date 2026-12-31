import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StorefrontLayout } from './components/StorefrontLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RouteErrorBoundary } from './components/RouteErrorBoundary';
import { PageLoader, TopProgressBar, BuildUpdateBanner } from './components/PageLoader';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { useAuthStore } from './stores/authStore';
import { useStoreData } from './stores/storeData';
import { warmStorefrontRoutes } from './utils/prefetch';

import { HomePage } from './pages/storefront/HomePage';
const ShopPage = lazyWithRetry(() => import('./pages/storefront/ShopPage'));
const ProductDetailPage = lazyWithRetry(() => import('./pages/storefront/ProductDetailPage'));
const CheckoutPage = lazyWithRetry(() => import('./pages/storefront/CheckoutPage'));
const AccountPage = lazyWithRetry(() => import('./pages/storefront/AccountPage'));
const TrackOrderPage = lazyWithRetry(() => import('./pages/storefront/TrackOrderPage'));
const PolicyPage = lazyWithRetry(() => import('./pages/storefront/PolicyPage'));

const AdminLayout = lazyWithRetry(() => import('./pages/admin/AdminLayout'));
const AdminOverview = lazyWithRetry(() => import('./pages/admin/AdminOverview'));
const AdminProducts = lazyWithRetry(() => import('./pages/admin/AdminProducts'));
const AdminCategories = lazyWithRetry(() => import('./pages/admin/AdminCategories'));
const AdminDealers = lazyWithRetry(() => import('./pages/admin/AdminDealers'));
const AdminOrders = lazyWithRetry(() => import('./pages/admin/AdminOrders'));
const AdminPayments = lazyWithRetry(() => import('./pages/admin/AdminPayments'));
const AdminUsers = lazyWithRetry(() => import('./pages/admin/AdminUsers'));
const AdminContent = lazyWithRetry(() => import('./pages/admin/AdminContent'));
const AdminActivity = lazyWithRetry(() => import('./pages/admin/AdminActivity'));
const AdminSettings = lazyWithRetry(() => import('./pages/admin/AdminSettings'));

const StaffLayout = lazyWithRetry(() => import('./pages/staff/StaffLayout'));
const StaffLoginPage = lazyWithRetry(() => import('./pages/staff/StaffLoginPage'));
const StaffDashboard = lazyWithRetry(() => import('./pages/staff/StaffDashboard'));
const StaffOrders = lazyWithRetry(() => import('./pages/staff/StaffOrders'));
const StaffInventory = lazyWithRetry(() => import('./pages/staff/StaffInventory'));
const StaffCustomers = lazyWithRetry(() => import('./pages/staff/StaffCustomers'));
const StaffCoupons = lazyWithRetry(() => import('./pages/staff/StaffCoupons'));
const StaffTasks = lazyWithRetry(() => import('./pages/staff/StaffTasks'));
const StaffReports = lazyWithRetry(() => import('./pages/staff/StaffReports'));
const StaffProfile = lazyWithRetry(() => import('./pages/staff/StaffProfile'));

export function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const hydrateFromSupabase = useStoreData((s) => s.hydrateFromSupabase);

  useEffect(() => {
    initAuth();
    const timer = setTimeout(() => {
      hydrateFromSupabase();
    }, 50);
    const cancelWarm = warmStorefrontRoutes();
    return () => {
      clearTimeout(timer);
      cancelWarm();
    };
  }, [initAuth, hydrateFromSupabase]);

  return (
    <BrowserRouter>
      <TopProgressBar />
      <BuildUpdateBanner />
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
          {/* Customer Storefront */}
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/track-order/:orderNumber" element={<TrackOrderPage />} />
            <Route path="/policies" element={<PolicyPage />} />
            <Route path="/policies/:section" element={<PolicyPage />} />
          </Route>

          {/* Admin Panel (Admin role only) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminOverview />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="dealers" element={<AdminDealers />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="content" element={<AdminContent />} />
            <Route path="activity" element={<AdminActivity />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          {/* Staff Panel Login */}
          <Route path="/staff/login" element={<StaffLoginPage />} />

          {/* Staff Panel (Staff & Admin roles + granular permissions) */}
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['staff', 'admin']}>
                <StaffLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StaffDashboard />} />
            <Route
              path="orders"
              element={
                <ProtectedRoute
                  allowedRoles={['staff', 'admin']}
                  requiredPermission={['can_manage_orders', 'can_manage_shipments']}
                >
                  <StaffOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="inventory"
              element={
                <ProtectedRoute
                  allowedRoles={['staff', 'admin']}
                  requiredPermission="can_manage_inventory"
                >
                  <StaffInventory />
                </ProtectedRoute>
              }
            />
            <Route
              path="customers"
              element={
                <ProtectedRoute
                  allowedRoles={['staff', 'admin']}
                  requiredPermission={['can_view_customers', 'can_handle_support']}
                >
                  <StaffCustomers />
                </ProtectedRoute>
              }
            />
            <Route
              path="coupons"
              element={
                <ProtectedRoute
                  allowedRoles={['staff', 'admin']}
                  requiredPermission="can_manage_coupons"
                >
                  <StaffCoupons />
                </ProtectedRoute>
              }
            />
            <Route path="tasks" element={<StaffTasks />} />
            <Route path="activity" element={<StaffReports />} />
            <Route path="profile" element={<StaffProfile />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
