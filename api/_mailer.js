import nodemailer from 'nodemailer';
import { buildServerAppUrl } from './_app-url.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatINR(amount) {
  const num = Number(amount || 0);
  return `&#8377;${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function sendTransactionalEmail(
  { to, subject, html, text },
  env = process.env
) {
  const recipient = String(to || '').trim();
  if (!recipient || !recipient.includes('@')) {
    return { ok: false, provider: null, error: 'Missing valid recipient email.' };
  }

  const smtpUser = (env.SMTP_USER || '').trim();
  const smtpPass = (env.SMTP_PASS || '').replace(/\s+/g, '');

  if (smtpUser && smtpPass) {
    const port = Number(env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host: (env.SMTP_HOST || 'smtp.gmail.com').trim(),
      port,
      secure: port === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const fromAddr = (env.EMAIL_FROM || `KOVA Studio <${smtpUser}>`).trim();
    const info = await transporter.sendMail({
      from: fromAddr,
      to: recipient,
      subject,
      html,
      text: text || undefined,
    });

    return {
      ok: Boolean(info?.messageId),
      provider: 'smtp',
      messageId: info?.messageId || null,
    };
  }

  const resendKey = (env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const fromAddr = (env.EMAIL_FROM || 'KOVA Studio <onboarding@resend.dev>').trim();
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddr,
        to: [recipient],
        subject,
        html,
        text: text || undefined,
      }),
    });

    const json = await resp.json().catch(() => ({}));
    return {
      ok: resp.ok,
      provider: 'resend',
      messageId: json?.id || null,
      error: resp.ok ? undefined : json?.message || 'Resend email failed.',
    };
  }

  return { ok: false, provider: null, error: 'No SMTP or Resend credentials configured.' };
}

export function buildOrderEmailHtml(order, env = process.env) {
  const trackUrl = order?.order_number
    ? buildServerAppUrl(`/track-order?order=${encodeURIComponent(order.order_number)}`, env)
    : buildServerAppUrl('/track-order', env);
  const trackLabel = trackUrl.replace(/^https?:\/\//i, '');
  const items = Array.isArray(order?.items) ? order.items : [];
  const addr = order?.shipping_address || {};
  const isPaid = String(order?.payment_status || '').toLowerCase() === 'paid';
  const paymentLabel = String(order?.payment_method || 'razorpay').toUpperCase();

  const itemRows = items
    .map((item) => {
      const qty = Number(item.quantity || 1);
      const lineTotal = Number(item.line_total ?? Number(item.unit_price || 0) * qty);
      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #E5E5E0;font-size:13px;color:#111111;">
            <strong>${escapeHtml(item.product_name || 'KOVA Object')}</strong>
            ${
              item.variant_name
                ? `<div style="font-size:11px;color:#6B6B6B;margin-top:2px;">Finish: ${escapeHtml(item.variant_name)}</div>`
                : ''
            }
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #E5E5E0;font-size:12px;color:#6B6B6B;text-align:center;font-family:monospace;">
            ${qty}
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #E5E5E0;font-size:13px;color:#111111;text-align:right;font-family:monospace;">
            ${formatINR(lineTotal)}
          </td>
        </tr>
      `;
    })
    .join('');

  const taxAmount =
    Number(order?.cgst_amount || 0) +
    Number(order?.sgst_amount || 0) +
    Number(order?.igst_amount || 0);

  return `
  <!doctype html>
  <html>
    <body style="margin:0;padding:24px;background-color:#F8F7F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111111;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E5E0;">
        <tr>
          <td style="padding:28px 28px 20px;border-bottom:1px solid #E5E5E0;">
            <div style="font-family:monospace;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#6B6B6B;">
              KOVA STUDIO · BENGALURU
            </div>
            <h1 style="margin:8px 0 4px;font-size:22px;font-weight:600;letter-spacing:-0.02em;color:#111111;">
              Order Confirmed
            </h1>
            <p style="margin:0;font-size:13px;color:#6B6B6B;">
              Thank you, ${escapeHtml(order?.customer_name || 'Customer')}. Your objects are queued for studio dispatch.
            </p>
          </td>
        </tr>

        <tr>
          <td style="padding:20px 28px;background:#FAF9F6;border-bottom:1px solid #E5E5E0;">
            <table width="100%" cellspacing="0" cellpadding="0" style="font-size:12px;">
              <tr>
                <td style="padding:4px 0;color:#6B6B6B;">Order Number</td>
                <td style="padding:4px 0;text-align:right;font-family:monospace;font-weight:600;color:#111111;">
                  ${escapeHtml(order?.order_number || '')}
                </td>
              </tr>
              ${
                order?.invoice_number
                  ? `<tr>
                      <td style="padding:4px 0;color:#6B6B6B;">GST Invoice</td>
                      <td style="padding:4px 0;text-align:right;font-family:monospace;color:#111111;">
                        ${escapeHtml(order.invoice_number)}
                      </td>
                    </tr>`
                  : ''
              }
              <tr>
                <td style="padding:4px 0;color:#6B6B6B;">Payment</td>
                <td style="padding:4px 0;text-align:right;font-family:monospace;color:#111111;">
                  ${escapeHtml(paymentLabel)} · ${isPaid ? 'PAID' : 'PAY ON DELIVERY'}
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <tr>
          <td style="padding:20px 28px;">
            <table width="100%" cellspacing="0" cellpadding="0">
              <thead>
                <tr>
                  <th align="left" style="padding-bottom:8px;border-bottom:1px solid #111111;font-family:monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.14em;color:#6B6B6B;">Item</th>
                  <th align="center" style="padding-bottom:8px;border-bottom:1px solid #111111;font-family:monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.14em;color:#6B6B6B;">Qty</th>
                  <th align="right" style="padding-bottom:8px;border-bottom:1px solid #111111;font-family:monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.14em;color:#6B6B6B;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${itemRows}
              </tbody>
            </table>

            <table width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;font-size:12px;">
              <tr>
                <td style="padding:4px 0;color:#6B6B6B;">Subtotal (incl. GST ${formatINR(taxAmount)})</td>
                <td style="padding:4px 0;text-align:right;font-family:monospace;">${formatINR(order?.subtotal)}</td>
              </tr>
              ${
                Number(order?.discount_amount || 0) > 0
                  ? `<tr>
                      <td style="padding:4px 0;color:#2D4A3E;">Discount${order?.coupon_code ? ` (${escapeHtml(order.coupon_code)})` : ''}</td>
                      <td style="padding:4px 0;text-align:right;font-family:monospace;color:#2D4A3E;">-${formatINR(order.discount_amount)}</td>
                    </tr>`
                  : ''
              }
              <tr>
                <td style="padding:4px 0;color:#6B6B6B;">Shipping</td>
                <td style="padding:4px 0;text-align:right;font-family:monospace;">
                  ${Number(order?.shipping_fee || 0) > 0 ? formatINR(order.shipping_fee) : 'Complimentary'}
                </td>
              </tr>
              <tr>
                <td style="padding:12px 0 0;border-top:1px solid #E5E5E0;font-size:14px;font-weight:600;color:#111111;">Total</td>
                <td style="padding:12px 0 0;border-top:1px solid #E5E5E0;text-align:right;font-family:monospace;font-size:15px;font-weight:600;color:#111111;">
                  ${formatINR(order?.total_amount)}
                </td>
              </tr>
            </table>
          </td>
        </tr>

        ${
          addr?.line1
            ? `<tr>
                <td style="padding:18px 28px;border-top:1px solid #E5E5E0;background:#FAF9F6;font-size:12px;color:#6B6B6B;">
                  <div style="font-family:monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.14em;margin-bottom:4px;color:#111111;">
                    Shipping Destination
                  </div>
                  ${escapeHtml(addr.line1)}, ${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} — ${escapeHtml(addr.pincode)}
                </td>
              </tr>`
            : ''
        }

        <tr>
          <td style="padding:16px 28px;border-top:1px solid #E5E5E0;font-size:11px;color:#6B6B6B;text-align:center;">
            Track your order anytime at <a href="${escapeHtml(trackUrl)}" style="color:#111111;">${escapeHtml(trackLabel)}</a>
          </td>
        </tr>
      </table>
    </body>
  </html>
  `;
}
