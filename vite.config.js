import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {
  createStripeCheckoutSession,
  verifyStripeCheckoutSession,
  createStripePaymentIntent,
  verifyStripePaymentIntent,
  listStripeTransactions,
  createRazorpayOrder,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
  listRazorpayTransactions,
  reconcileRazorpayPayment,
  refundRazorpayPayment,
} from './api/_payment-handlers.js';
import {
  handleTrackOrder,
  handleSendOrderConfirmation,
  handleSendOrderStatus,
  handleSendPaymentReceipt,
  handleSendRefundEmail,
  handleSendEmailTestSuite,
} from './api/_track-order.js';
import inviteStaffHandler from './api/admin/invite-staff.js';

function readRawText(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function attachPaymentMiddleware(middlewares, env) {
  middlewares.use(async (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next();

    const urlObj = new URL(req.url, 'http://localhost');
    const sendJson = (status, data) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data));
    };

    try {
      if (urlObj.pathname === '/api/stripe/create-session' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await createStripeCheckoutSession(body, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/stripe/verify-session' && req.method === 'GET') {
        const sessionId = urlObj.searchParams.get('session_id');
        const result = await verifyStripeCheckoutSession(sessionId, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/stripe/create-intent' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await createStripePaymentIntent(body, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/stripe/verify-intent' && req.method === 'GET') {
        const paymentIntentId = urlObj.searchParams.get('payment_intent');
        const result = await verifyStripePaymentIntent(paymentIntentId, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/stripe/transactions' && req.method === 'GET') {
        const result = await listStripeTransactions(env, req);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/razorpay/create-order' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await createRazorpayOrder(body, env, req);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/razorpay/verify-payment' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await verifyRazorpayPayment(body, env, req);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/razorpay/transactions' && req.method === 'GET') {
        const result = await listRazorpayTransactions(env, req);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/razorpay/reconcile' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await reconcileRazorpayPayment(body, env, req);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/razorpay/refund' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await refundRazorpayPayment(body, env, req);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/admin/invite-staff' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const prevEnv = { ...process.env };
        Object.assign(process.env, env);
        try {
          const mockRes = {
            status(code) {
              this._code = code;
              return this;
            },
            json(payload) {
              return sendJson(this._code || 200, payload);
            },
          };
          return await inviteStaffHandler({ ...req, body }, mockRes);
        } finally {
          for (const key of Object.keys(process.env)) {
            if (!(key in prevEnv)) delete process.env[key];
          }
          Object.assign(process.env, prevEnv);
        }
      }

      if (urlObj.pathname === '/api/orders/track' && (req.method === 'GET' || req.method === 'POST')) {
        const body = req.method === 'POST' ? await readJsonBody(req) : {};
        const result = await handleTrackOrder({ ...req, url: req.url, body }, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/orders/send-confirmation' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await handleSendOrderConfirmation({ ...req, body }, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/orders/send-status' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await handleSendOrderStatus({ ...req, body }, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/orders/send-payment' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await handleSendPaymentReceipt({ ...req, body }, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/orders/send-refund' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await handleSendRefundEmail({ ...req, body }, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/orders/send-test-suite' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await handleSendEmailTestSuite({ ...req, body }, env);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/razorpay/webhook' && req.method === 'POST') {
        const raw = await readRawText(req);
        const signature = req.headers['x-razorpay-signature'];
        const eventId = req.headers['x-razorpay-event-id'] || '';
        const result = await handleRazorpayWebhook(raw, signature, env, eventId);
        return sendJson(result.status, result.data);
      }

      if (urlObj.pathname === '/api/razorpay/webhook' && req.method === 'GET') {
        return sendJson(200, {
          ok: true,
          endpoint: 'kova-razorpay-webhook',
          signature_verification: Boolean(env.RAZORPAY_WEBHOOK_SECRET),
        });
      }

      return sendJson(404, { error: 'API route not found' });
    } catch (err) {
      return sendJson(500, { error: err?.message || 'Payment server error' });
    }
  });
}

function kovaPaymentApiPlugin(buildId) {
  let loadedEnv = {};
  return {
    name: 'kova-payment-api',
    configResolved(config) {
      loadedEnv = {
        ...process.env,
        ...loadEnv(config.mode, config.root, ''),
      };
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/version.json')) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          return res.end(JSON.stringify({ buildId }));
        }
        return next();
      });
      attachPaymentMiddleware(server.middlewares, loadedEnv);
    },
    configurePreviewServer(server) {
      attachPaymentMiddleware(server.middlewares, loadedEnv);
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ buildId }),
      });
    },
  };
}

const BUILD_ID = String(Date.now());

export default defineConfig({
  define: {
    __KOVA_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [react(), tailwindcss(), kovaPaymentApiPlugin(BUILD_ID)],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/data/') || id.includes('\\src\\data\\')) {
            return 'catalog-vendor';
          }
          if (id.includes('node_modules')) {
            if (/react-dom|react-router-dom|\/react\/|zustand/.test(id.replace(/\\/g, '/'))) {
              return 'react-vendor';
            }
            if (/framer-motion|lucide-react/.test(id)) {
              return 'motion-vendor';
            }
            if (/@supabase/.test(id)) {
              return 'supabase-vendor';
            }
          }
        },
      },
    },
  },
});
