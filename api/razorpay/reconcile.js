import { reconcileRazorpayPayment } from '../_payment-handlers.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  const result = await reconcileRazorpayPayment(req.body || {}, process.env, req);
  return res.status(result.status).json(result.data);
}
