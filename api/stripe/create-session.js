import { createStripeCheckoutSession } from '../_payment-handlers.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  const result = await createStripeCheckoutSession(req.body || {}, process.env);
  return res.status(result.status).json(result.data);
}
