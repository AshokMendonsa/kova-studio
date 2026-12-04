import { verifyStripePaymentIntent } from '../_payment-handlers.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  const paymentIntentId = req.query?.payment_intent;
  const result = await verifyStripePaymentIntent(paymentIntentId, process.env);
  return res.status(result.status).json(result.data);
}
