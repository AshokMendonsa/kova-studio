import {
  listRazorpayTransactions,
  reconcileRazorpayPayment,
  refundRazorpayPayment,
} from '../_payment-handlers.js';

export default async function handler(req, res) {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const op =
    urlObj.searchParams.get('op') ||
    req.query?.op ||
    req.body?.op ||
    (req.method === 'GET' ? 'transactions' : '');

  if (req.method === 'GET' && op === 'transactions') {
    const result = await listRazorpayTransactions(process.env, req);
    return res.status(result.status).json(result.data);
  }

  if (req.method === 'POST' && op === 'reconcile') {
    const result = await reconcileRazorpayPayment(req.body || {}, process.env, req);
    return res.status(result.status).json(result.data);
  }

  if (req.method === 'POST' && op === 'refund') {
    const result = await refundRazorpayPayment(req.body || {}, process.env, req);
    return res.status(result.status).json(result.data);
  }

  return res.status(405).json({ error: 'Unsupported Razorpay admin operation or method.' });
}
