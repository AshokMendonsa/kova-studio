import { verifyStripeCheckoutSession } from '../_payment-handlers.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  const sessionId = req.query?.session_id;
  const result = await verifyStripeCheckoutSession(sessionId, process.env);
  return res.status(result.status).json(result.data);
}
