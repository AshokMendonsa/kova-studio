import {
  handleSendEmailTestSuite,
  handleSendOrderConfirmation,
  handleSendOrderStatus,
  handleSendPaymentReceipt,
  handleSendRefundEmail,
  handleTrackOrder,
} from '../_track-order.js';

export default async function handler(req, res) {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const op = urlObj.searchParams.get('op') || req.query?.op || '';

  if (op === 'track' || req.method === 'GET') {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }
    try {
      const result = await handleTrackOrder(req, process.env);
      return res.status(result.status).json(result.data);
    } catch (err) {
      return res.status(500).json({ error: err?.message || 'Unable to track order.' });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (op === 'status') {
    try {
      const result = await handleSendOrderStatus(req, process.env);
      return res.status(result.status).json(result.data);
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Unable to send order status email.',
      });
    }
  }

  if (op === 'payment') {
    try {
      const result = await handleSendPaymentReceipt(req, process.env);
      return res.status(result.status).json(result.data);
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Unable to send payment receipt email.',
      });
    }
  }

  if (op === 'refund') {
    try {
      const result = await handleSendRefundEmail(req, process.env);
      return res.status(result.status).json(result.data);
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Unable to send refund email.',
      });
    }
  }

  if (op === 'test-suite') {
    try {
      const result = await handleSendEmailTestSuite(req, process.env);
      return res.status(result.status).json(result.data);
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Unable to run email test suite.',
      });
    }
  }

  try {
    const result = await handleSendOrderConfirmation(req, process.env);
    return res.status(result.status).json(result.data);
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Unable to send order confirmation email.',
    });
  }
}
