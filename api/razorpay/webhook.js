import { handleRazorpayWebhook } from '../_payment-handlers.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

function readRawBody(req) {
  if (typeof req.body === 'string') return Promise.resolve(req.body);
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
    return Promise.resolve(JSON.stringify(req.body));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      endpoint: 'kova-razorpay-webhook',
      signature_verification: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const rawBody = await readRawBody(req);
    const signature = req.headers['x-razorpay-signature'];
    const eventId = req.headers['x-razorpay-event-id'] || '';
    const result = await handleRazorpayWebhook(rawBody, signature, process.env, eventId);
    return res.status(result.status).json(result.data);
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Webhook processing error.' });
  }
}
