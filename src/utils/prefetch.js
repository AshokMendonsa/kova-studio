const routeImporters = [
  { match: /^\/shop/, load: () => import('../pages/storefront/ShopPage'), warm: true },
  { match: /^\/product\//, load: () => import('../pages/storefront/ProductDetailPage'), warm: false },
  { match: /^\/checkout/, load: () => import('../pages/storefront/CheckoutPage'), warm: false },
  { match: /^\/account/, load: () => import('../pages/storefront/AccountPage'), warm: false },
  { match: /^\/track-order/, load: () => import('../pages/storefront/TrackOrderPage'), warm: false },
  { match: /^\/policies/, load: () => import('../pages/storefront/PolicyPage'), warm: false },
  { match: /^\/admin/, load: () => import('../pages/admin/AdminLayout'), warm: false },
  { match: /^\/admin\/?$/, load: () => import('../pages/admin/AdminOverview'), warm: false },
  { match: /^\/admin\/payments/, load: () => import('../pages/admin/AdminPayments'), warm: false },
  { match: /^\/admin\/orders/, load: () => import('../pages/admin/AdminOrders'), warm: false },
  { match: /^\/staff\/login/, load: () => import('../pages/staff/StaffLoginPage'), warm: false },
  { match: /^\/staff/, load: () => import('../pages/staff/StaffLayout'), warm: false },
  { match: /^\/staff\/?$/, load: () => import('../pages/staff/StaffDashboard'), warm: false },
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
    routeImporters
      .filter((entry) => entry.warm)
      .forEach((entry) => {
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
    const id = window.requestIdleCallback(warm, { timeout: 3000 });
    return () => window.cancelIdleCallback?.(id);
  }
  const t = setTimeout(warm, 1800);
  return () => clearTimeout(t);
}
