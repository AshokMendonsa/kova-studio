import { buildOrderEmailHtml, sendTransactionalEmail } from '../_mailer.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const order = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const email = String(order.customer_email || '').trim();
    const orderNumber = String(order.order_number || '').trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: 'Valid customer_email is required.' });
    }
    if (!orderNumber) {
      return res.status(400).json({ ok: false, error: 'order_number is required.' });
    }

    const result = await sendTransactionalEmail({
      to: email,
      subject: `KOVA Studio Order Confirmed · ${orderNumber}`,
      html: buildOrderEmailHtml(order, process.env),
      text: `Thank you for ordering from KOVA Studio. Order ${orderNumber} (Total INR ${Number(order.total_amount || 0).toLocaleString('en-IN')}) has been confirmed.`,
    });

    return res.status(200).json({
      ok: result.ok,
      provider: result.provider,
      messageId: result.messageId || null,
      error: result.error || null,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err?.message || 'Unable to send order confirmation email.',
    });
  }
}
