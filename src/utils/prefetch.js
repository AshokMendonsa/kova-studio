const routeImporters = [
  { match: /^\/shop/, load: () => import('../pages/storefront/ShopPage') },
  { match: /^\/product\//, load: () => import('../pages/storefront/ProductDetailPage') },
  { match: /^\/checkout/, load: () => import('../pages/storefront/CheckoutPage') },
  { match: /^\/account/, load: () => import('../pages/storefront/AccountPage') },
  { match: /^\/track-order/, load: () => import('../pages/storefront/TrackOrderPage') },
  { match: /^\/admin/, load: () => import('../pages/admin/AdminLayout') },
  { match: /^\/admin\/?$/, load: () => import('../pages/admin/AdminOverview') },
  { match: /^\/admin\/payments/, load: () => import('../pages/admin/AdminPayments') },
  { match: /^\/admin\/orders/, load: () => import('../pages/admin/AdminOrders') },
  { match: /^\/staff\/login/, load: () => import('../pages/staff/StaffLoginPage') },
  { match: /^\/staff/, load: () => import('../pages/staff/StaffLayout') },
  { match: /^\/staff\/?$/, load: () => import('../pages/staff/StaffDashboard') },
];

const warmed = new Set();

export function prefetchRoute(to) {
  const path = String(to || '').split('?')[0];
  for (const entry of routeImporters) {
    if (entry.match.test(path) && !warmed.has(entry.match)) {
      warmed.add(entry.match);
      entry.load().catch(() => {
        warmed.delete(entry.match);
      });
      break;
    }
  }
}

export function warmStorefrontRoutes() {
  const warm = () => {
    routeImporters.forEach((entry) => {
      if (!warmed.has(entry.match)) {
        warmed.add(entry.match);
        entry.load().catch(() => {
          warmed.delete(entry.match);
        });
      }
    });
  };

  if (typeof window === 'undefined') return () => {};
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(warm, { timeout: 2200 });
    return () => window.cancelIdleCallback?.(id);
  }
  const t = setTimeout(warm, 900);
  return () => clearTimeout(t);
}
