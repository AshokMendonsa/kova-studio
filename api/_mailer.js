import crypto from 'node:crypto';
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

function formatINRText(amount) {
  const num = Number(amount || 0);
  return `INR ${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function htmlToPlainFallback(html = '') {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#8377;/gi, 'INR ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapTransactionalHtml({ title, lead, bodyHtml, order = {}, env = process.env }) {
  const trackUrl = buildServerAppUrl('/track-order', env);
  const seller = order?.seller_snapshot || {};
  const legalName = seller.legal_name || 'KOVA Essentials Private Limited';
  const address =
    seller.business_address || '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038';
  const gstin = seller.gstin || '29AABCK4829L1Z5';
  const supportEmail = seller.support_email || 'care@kova.studio';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#F7F6F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E5E0;">
    <tr>
      <td style="padding:28px 28px 20px;border-bottom:1px solid #E5E5E0;">
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#6B6B6B;">
          KOVA STUDIO
        </div>
        <h1 style="margin:8px 0 6px;font-size:20px;font-weight:600;color:#111111;">
          ${escapeHtml(title)}
        </h1>
        ${
          lead
            ? `<p style="margin:0;font-size:13px;line-height:1.5;color:#525252;">${escapeHtml(lead)}</p>`
            : ''
        }
      </td>
    </tr>
    ${bodyHtml}
    <tr>
      <td style="padding:18px 28px;border-top:1px solid #E5E5E0;background:#FAF9F6;font-size:11px;line-height:1.6;color:#6B6B6B;">
        <div style="color:#111111;font-weight:600;">${escapeHtml(legalName)}</div>
        <div>${escapeHtml(address)} | GSTIN: ${escapeHtml(gstin)}</div>
        <div style="margin-top:4px;">
          Questions about this order? Reply to this email or contact ${escapeHtml(supportEmail)}.
          <a href="${escapeHtml(trackUrl)}" style="color:#111111;text-decoration:underline;">Track Orders</a>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendTransactionalEmail(
  { to, subject, html, text, replyTo },
  env = process.env
) {
  const recipient = String(to || '').trim();
  if (!recipient || !recipient.includes('@')) {
    return { ok: false, provider: null, error: 'Missing valid recipient email.' };
  }

  const cleanSubject = String(subject || '').replace(/[\r\n]+/g, ' ').trim();
  const plainText = String(text || '').trim() || htmlToPlainFallback(html);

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
      replyTo: replyTo ? String(replyTo).trim() : smtpUser,
      subject: cleanSubject,
      text: plainText,
      html: html || undefined,
      headers: {
        'X-Entity-Ref-ID': crypto.randomUUID(),
        'X-Auto-Response-Suppress': 'OOF, AutoReply',
      },
    });

    return {
      ok: Boolean(info?.messageId),
      provider: 'smtp',
      messageId: info?.messageId || null,
    };
  }

  const emailServerUrl = (env.EMAIL_SERVER_URL || '').trim().replace(/\/+$/, '');
  const emailApiKey = (env.EMAIL_API_KEY || '').trim();
  if (emailServerUrl && emailApiKey) {
    try {
      const resp = await fetch(`${emailServerUrl}/api/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': emailApiKey,
        },
        body: JSON.stringify({
          to: recipient,
          subject: cleanSubject,
          html,
          text: plainText,
          replyTo,
        }),
      });
      const json = await resp.json().catch(() => ({}));
      return {
        ok: Boolean(resp.ok && json?.ok),
        provider: 'kova-email-server',
        messageId: json?.messageId || null,
        error: json?.error,
      };
    } catch (err) {
      return { ok: false, provider: 'kova-email-server', error: err?.message };
    }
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
        subject: cleanSubject,
        html,
        text: plainText,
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

  return { ok: false, provider: null, error: 'No SMTP, email server, or Resend credentials configured.' };
}

export function buildOrderEmailText(order, env = process.env) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const addr = order?.shipping_address || {};
  const isPaid = String(order?.payment_status || '').toLowerCase() === 'paid';
  const paymentLabel = String(order?.payment_method || 'razorpay').toUpperCase();
  const trackUrl = order?.order_number
    ? buildServerAppUrl(`/track-order?order=${encodeURIComponent(order.order_number)}`, env)
    : buildServerAppUrl('/track-order', env);
  const taxAmount =
    Number(order?.cgst_amount || 0) +
    Number(order?.sgst_amount || 0) +
    Number(order?.igst_amount || 0);

  return [
    `Order Confirmation - ${order?.order_number || ''}`,
    `Hello ${order?.customer_name || 'Customer'},`,
    `Your order ${order?.order_number || ''} has been registered and is being prepared.`,
    order?.invoice_number ? `Invoice: ${order.invoice_number}` : '',
    `Payment: ${paymentLabel} (${isPaid ? 'PAID' : 'PAY ON DELIVERY'})`,
    order?.payment_reference ? `Payment Reference: ${order.payment_reference}` : '',
    '',
    'Items:',
    ...items.map((it) => {
      const qty = Number(it.quantity || 1);
      const lineTotal = Number(it.line_total ?? Number(it.unit_price || 0) * qty);
      return `- ${qty}x ${it.product_name || 'Item'} (${it.variant_name || 'Standard'}): ${formatINRText(lineTotal)}`;
    }),
    '',
    `Subtotal: ${formatINRText(order?.subtotal)}`,
    Number(order?.discount_amount || 0) > 0
      ? `Discount: -${formatINRText(order.discount_amount)}`
      : '',
    `GST (${order?.tax_type === 'IGST' ? 'IGST' : 'CGST + SGST'}): ${formatINRText(taxAmount)}`,
    `Shipping: ${Number(order?.shipping_fee || 0) > 0 ? formatINRText(order.shipping_fee) : 'Complimentary'}`,
    `Total: ${formatINRText(order?.total_amount)}`,
    addr?.line1
      ? `Delivery Address: ${addr.line1}, ${addr.city}, ${addr.state} - ${addr.pincode}`
      : '',
    `Track your order and view invoice: ${trackUrl}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildOrderEmailHtml(order, env = process.env) {
  const trackUrl = order?.order_number
    ? buildServerAppUrl(`/track-order?order=${encodeURIComponent(order.order_number)}`, env)
    : buildServerAppUrl('/track-order', env);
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
          <td style="padding:10px 0;border-bottom:1px solid #E5E5E0;font-size:13px;color:#111111;">
            <strong>${escapeHtml(item.product_name || 'Item')}</strong>
            ${
              item.variant_name
                ? `<div style="font-size:11px;color:#6B6B6B;margin-top:2px;">Variant: ${escapeHtml(item.variant_name)}${item.hsn_code ? ` | HSN ${escapeHtml(item.hsn_code)}` : ''}</div>`
                : ''
            }
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #E5E5E0;font-size:12px;color:#525252;text-align:center;font-family:monospace;">
            ${qty}
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #E5E5E0;font-size:13px;color:#111111;text-align:right;font-family:monospace;">
            ${formatINRText(lineTotal)}
          </td>
        </tr>`;
    })
    .join('');

  const taxAmount =
    Number(order?.cgst_amount || 0) +
    Number(order?.sgst_amount || 0) +
    Number(order?.igst_amount || 0);

  const bodyHtml = `
    <tr>
      <td style="padding:18px 28px;background:#FAF9F6;border-bottom:1px solid #E5E5E0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:12px;">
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
            <td style="padding:4px 0;color:#6B6B6B;">Payment Status</td>
            <td style="padding:4px 0;text-align:right;font-family:monospace;color:#111111;">
              ${escapeHtml(paymentLabel)} - ${isPaid ? 'PAID' : 'PAY ON DELIVERY'}
            </td>
          </tr>
          ${
            order?.payment_reference
              ? `<tr>
                  <td style="padding:4px 0;color:#6B6B6B;">Payment Reference</td>
                  <td style="padding:4px 0;text-align:right;font-family:monospace;color:#111111;">
                    ${escapeHtml(order.payment_reference)}
                  </td>
                </tr>`
              : ''
          }
        </table>
      </td>
    </tr>

    <tr>
      <td style="padding:20px 28px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <thead>
            <tr>
              <th align="left" style="padding-bottom:8px;border-bottom:1px solid #111111;font-family:monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.12em;color:#6B6B6B;">Item</th>
              <th align="center" style="padding-bottom:8px;border-bottom:1px solid #111111;font-family:monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.12em;color:#6B6B6B;">Qty</th>
              <th align="right" style="padding-bottom:8px;border-bottom:1px solid #111111;font-family:monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.12em;color:#6B6B6B;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows}
          </tbody>
        </table>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;font-size:12px;">
          <tr>
            <td style="padding:4px 0;color:#6B6B6B;">Subtotal</td>
            <td style="padding:4px 0;text-align:right;font-family:monospace;">${formatINRText(order?.subtotal)}</td>
          </tr>
          ${
            Number(order?.discount_amount || 0) > 0
              ? `<tr>
                  <td style="padding:4px 0;color:#2D4A3E;">Discount${order?.coupon_code ? ` (${escapeHtml(order.coupon_code)})` : ''}</td>
                  <td style="padding:4px 0;text-align:right;font-family:monospace;color:#2D4A3E;">-${formatINRText(order.discount_amount)}</td>
                </tr>`
              : ''
          }
          <tr>
            <td style="padding:4px 0;color:#6B6B6B;">GST (${order?.tax_type === 'IGST' ? 'IGST' : 'CGST + SGST'})</td>
            <td style="padding:4px 0;text-align:right;font-family:monospace;">${formatINRText(taxAmount)}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;color:#6B6B6B;">Shipping</td>
            <td style="padding:4px 0;text-align:right;font-family:monospace;">
              ${Number(order?.shipping_fee || 0) > 0 ? formatINRText(order.shipping_fee) : 'Complimentary'}
            </td>
          </tr>
          <tr>
            <td style="padding:12px 0 0;border-top:1px solid #E5E5E0;font-size:14px;font-weight:600;color:#111111;">Total</td>
            <td style="padding:12px 0 0;border-top:1px solid #E5E5E0;text-align:right;font-family:monospace;font-size:15px;font-weight:600;color:#111111;">
              ${formatINRText(order?.total_amount)}
            </td>
          </tr>
        </table>
      </td>
    </tr>

    ${
      addr?.line1
        ? `<tr>
            <td style="padding:16px 28px;border-top:1px solid #E5E5E0;background:#FAF9F6;font-size:12px;color:#525252;">
              <div style="font-family:monospace;font-size:10px;text-transform:uppercase;letter-spacing:0.12em;margin-bottom:4px;color:#111111;">
                Delivery Address
              </div>
              ${escapeHtml(addr.line1)}, ${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} - ${escapeHtml(addr.pincode)}
            </td>
          </tr>`
        : ''
    }
    <tr>
      <td style="padding:20px 28px;border-top:1px solid #E5E5E0;">
        <a href="${escapeHtml(trackUrl)}" style="display:inline-block;padding:11px 20px;background:#111111;color:#FFFFFF;text-decoration:none;font-family:monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;">
          Track Order &amp; Invoice
        </a>
      </td>
    </tr>`;

  return wrapTransactionalHtml({
    title: 'Order Confirmation',
    lead: `Thank you, ${order?.customer_name || 'Customer'}. Your order has been registered and is being prepared.`,
    bodyHtml,
    order,
    env,
  });
}

export function buildOrderStatusEmail(payload, env = process.env) {
  const status = String(payload?.status || 'Updated').trim();
  const dispatchStage = String(payload?.dispatch_status || '').trim();
  const orderNumber = String(payload?.order_number || '').trim();
  const carrier = String(payload?.courier_name || payload?.carrier || '').trim();
  const tracking = String(payload?.tracking_number || '').trim();
  const note = String(payload?.delivery_notes || payload?.note || '').trim();
  const trackUrl = orderNumber
    ? buildServerAppUrl(`/track-order?order=${encodeURIComponent(orderNumber)}`, env)
    : buildServerAppUrl('/track-order', env);

  const bodyHtml = `
    <tr>
      <td style="padding:22px 28px;font-size:13px;line-height:1.6;color:#111111;">
        <p style="margin:0 0 12px;">Your order <strong>${escapeHtml(orderNumber)}</strong> status has been updated to:</p>
        <div style="display:inline-block;padding:8px 14px;background:#111111;color:#FFFFFF;font-family:monospace;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;">
          ${escapeHtml(status)}${dispatchStage ? ` (${escapeHtml(dispatchStage.replace(/_/g, ' '))})` : ''}
        </div>
        ${
          carrier || tracking
            ? `<div style="margin-top:16px;padding:14px;background:#FAF9F6;border:1px solid #E5E5E0;font-size:12px;">
                ${carrier ? `<div><strong>Courier Partner:</strong> ${escapeHtml(carrier)}</div>` : ''}
                ${tracking ? `<div style="margin-top:4px;font-family:monospace;"><strong>Tracking Number (AWB):</strong> ${escapeHtml(tracking)}</div>` : ''}
              </div>`
            : ''
        }
        ${note ? `<p style="margin:14px 0 0;color:#525252;"><strong>Dispatch Note:</strong> ${escapeHtml(note)}</p>` : ''}
        <p style="margin:20px 0 0;">
          <a href="${escapeHtml(trackUrl)}" style="display:inline-block;padding:11px 20px;background:#111111;color:#FFFFFF;text-decoration:none;font-family:monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;">
            Track Shipment
          </a>
        </p>
      </td>
    </tr>`;

  const text = [
    `Order Update (${status}) - ${orderNumber}`,
    `Hello ${payload?.customer_name || 'Customer'},`,
    `Your order ${orderNumber} status is now: ${status}${dispatchStage ? ` (${dispatchStage.replace(/_/g, ' ')})` : ''}.`,
    carrier ? `Courier Partner: ${carrier}` : '',
    tracking ? `Tracking Number (AWB): ${tracking}` : '',
    note ? `Note: ${note}` : '',
    `Track your shipment: ${trackUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Order Update (${status}) - ${orderNumber}`,
    html: wrapTransactionalHtml({
      title: `Order Status: ${status}`,
      lead: `Hello ${payload?.customer_name || 'Customer'}, here is an update on your KOVA Studio order.`,
      bodyHtml,
      order: payload,
      env,
    }),
    text,
  };
}

export function buildPaymentReceiptEmail({ orderNumber, paymentId, amountInr, customerName }, env = process.env) {
  const trackUrl = orderNumber
    ? buildServerAppUrl(`/track-order?order=${encodeURIComponent(orderNumber)}`, env)
    : buildServerAppUrl('/track-order', env);

  const bodyHtml = `
    <tr>
      <td style="padding:22px 28px;font-size:13px;line-height:1.6;color:#111111;">
        <p style="margin:0 0 12px;">Your Razorpay payment of <strong>${escapeHtml(formatINRText(amountInr))}</strong> has been confirmed.</p>
        <div style="padding:14px;background:#FAF9F6;border:1px solid #E5E5E0;font-size:12px;font-family:monospace;">
          <div>Order Reference: ${escapeHtml(orderNumber || 'KOVA Studio')}</div>
          <div style="margin-top:4px;">Payment ID: ${escapeHtml(paymentId || 'Captured')}</div>
        </div>
        <p style="margin:20px 0 0;">
          <a href="${escapeHtml(trackUrl)}" style="display:inline-block;padding:11px 20px;background:#111111;color:#FFFFFF;text-decoration:none;font-family:monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;">
            View Order Status
          </a>
        </p>
      </td>
    </tr>`;

  const text = [
    `Payment Receipt - ${orderNumber || paymentId}`,
    `Hello ${customerName || 'Customer'},`,
    `Your Razorpay payment of ${formatINRText(amountInr)} (Payment ID: ${paymentId || 'Captured'}) has been confirmed.`,
    `Order Reference: ${orderNumber || 'KOVA Studio'}`,
    `Track order status: ${trackUrl}`,
  ].join('\n');

  return {
    subject: `Payment Receipt - ${orderNumber || paymentId || 'KOVA Studio'}`,
    html: wrapTransactionalHtml({
      title: 'Payment Receipt',
      lead: `Thank you, ${customerName || 'Customer'}. Your payment has been verified.`,
      bodyHtml,
      order: { order_number: orderNumber },
      env,
    }),
    text,
  };
}
