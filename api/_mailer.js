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

function resolveSenderEmail(env = process.env) {
  const fromRaw = String(env.EMAIL_FROM || '').trim();
  const match = fromRaw.match(/<([^>]+)>/);
  if (match?.[1]) return match[1].trim();
  if (fromRaw.includes('@')) return fromRaw;
  return String(env.SMTP_USER || '').trim();
}

function resolveSupportEmail(order = {}, env = process.env) {
  const senderEmail = resolveSenderEmail(env);
  const sellerSupport = String(order?.seller_snapshot?.support_email || '').trim();
  if (senderEmail && sellerSupport) {
    const senderDomain = senderEmail.split('@')[1]?.toLowerCase();
    const supportDomain = sellerSupport.split('@')[1]?.toLowerCase();
    if (senderDomain && supportDomain === senderDomain) {
      return sellerSupport;
    }
  }
  return senderEmail || sellerSupport || '';
}

function wrapTransactionalHtml({ title, greeting, bodyHtml, order = {}, env = process.env }) {
  const trackUrl = order?.order_number
    ? buildServerAppUrl(`/track-order?order=${encodeURIComponent(order.order_number)}`, env)
    : buildServerAppUrl('/track-order', env);
  const seller = order?.seller_snapshot || {};
  const storeName = seller.store_name || 'KOVA Studio';
  const supportEmail = resolveSupportEmail(order, env);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:24px 16px;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;font-size:14px;line-height:1.6;">
  <div style="max-width:560px;margin:0 auto;">
    <p style="margin:0 0 16px;font-weight:600;font-size:15px;color:#111111;">${escapeHtml(storeName)}</p>
    ${greeting ? `<p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>` : ''}
    ${bodyHtml}
    <p style="margin:24px 0 8px;">
      View your order status and tax invoice:<br />
      <a href="${escapeHtml(trackUrl)}" style="color:#111111;text-decoration:underline;word-break:break-all;">${escapeHtml(trackUrl)}</a>
    </p>
    <p style="margin:20px 0 0;padding-top:16px;border-top:1px solid #e5e5e5;font-size:12px;color:#555555;">
      Best regards,<br />
      ${escapeHtml(storeName)}${supportEmail ? `<br />Reply to: ${escapeHtml(supportEmail)}` : ''}
    </p>
  </div>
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
      disableFileAccess: true,
      disableUrlAccess: true,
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
  const supportEmail = resolveSupportEmail(order, env);

  return [
    `Hi ${order?.customer_name || 'there'},`,
    '',
    `Thanks for your order with KOVA Studio. We have received order ${order?.order_number || ''} and are preparing it for dispatch.`,
    order?.invoice_number ? `Invoice reference: ${order.invoice_number}` : '',
    `Payment: ${paymentLabel} (${isPaid ? 'Paid' : 'Pay on delivery'})`,
    order?.payment_reference ? `Payment reference: ${order.payment_reference}` : '',
    '',
    'Order summary:',
    ...items.map((it) => {
      const qty = Number(it.quantity || 1);
      const lineTotal = Number(it.line_total ?? Number(it.unit_price || 0) * qty);
      return `- ${qty} x ${it.product_name || 'Item'} (${it.variant_name || 'Standard'}): ${formatINRText(lineTotal)}`;
    }),
    '',
    `Subtotal: ${formatINRText(order?.subtotal)}`,
    Number(order?.discount_amount || 0) > 0
      ? `Discount: -${formatINRText(order.discount_amount)}`
      : '',
    `GST (${order?.tax_type === 'IGST' ? 'IGST' : 'CGST + SGST'}): ${formatINRText(taxAmount)}`,
    `Shipping: ${Number(order?.shipping_fee || 0) > 0 ? formatINRText(order.shipping_fee) : 'Free'}`,
    `Total: ${formatINRText(order?.total_amount)}`,
    addr?.line1
      ? `Delivery address: ${addr.line1}, ${addr.city}, ${addr.state} - ${addr.pincode}`
      : '',
    '',
    `View your order status and tax invoice: ${trackUrl}`,
    '',
    'Best regards,',
    'KOVA Studio',
    supportEmail ? `Reply to: ${supportEmail}` : '',
  ]
    .filter((line) => line !== undefined)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildOrderEmailHtml(order, env = process.env) {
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
          <td style="padding:8px 0;border-bottom:1px solid #eeeeee;color:#111111;">
            ${escapeHtml(item.product_name || 'Item')}${item.variant_name ? ` (${escapeHtml(item.variant_name)})` : ''} x ${qty}
          </td>
          <td style="padding:8px 0;border-bottom:1px solid #eeeeee;color:#111111;text-align:right;">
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
    <p style="margin:0 0 14px;color:#333333;">
      Thanks for your order with KOVA Studio. We have received order <strong>${escapeHtml(order?.order_number || '')}</strong> and are preparing it for dispatch.
    </p>
    <p style="margin:0 0 16px;color:#555555;font-size:13px;">
      Order: ${escapeHtml(order?.order_number || '')}<br />
      ${order?.invoice_number ? `Invoice reference: ${escapeHtml(order.invoice_number)}<br />` : ''}
      Payment: ${escapeHtml(paymentLabel)} (${isPaid ? 'Paid' : 'Pay on delivery'})
      ${order?.payment_reference ? `<br />Payment reference: ${escapeHtml(order.payment_reference)}` : ''}
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:13px;margin:12px 0;">
      <tbody>
        ${itemRows}
        <tr>
          <td style="padding:8px 0 4px;color:#555555;">Subtotal</td>
          <td style="padding:8px 0 4px;text-align:right;color:#111111;">${formatINRText(order?.subtotal)}</td>
        </tr>
        ${
          Number(order?.discount_amount || 0) > 0
            ? `<tr>
                <td style="padding:4px 0;color:#2D4A3E;">Discount${order?.coupon_code ? ` (${escapeHtml(order.coupon_code)})` : ''}</td>
                <td style="padding:4px 0;text-align:right;color:#2D4A3E;">-${formatINRText(order.discount_amount)}</td>
              </tr>`
            : ''
        }
        <tr>
          <td style="padding:4px 0;color:#555555;">GST (${order?.tax_type === 'IGST' ? 'IGST' : 'CGST + SGST'})</td>
          <td style="padding:4px 0;text-align:right;color:#111111;">${formatINRText(taxAmount)}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#555555;">Shipping</td>
          <td style="padding:4px 0;text-align:right;color:#111111;">${Number(order?.shipping_fee || 0) > 0 ? formatINRText(order.shipping_fee) : 'Free'}</td>
        </tr>
        <tr>
          <td style="padding:10px 0 0;border-top:1px solid #cccccc;font-weight:600;color:#111111;">Total</td>
          <td style="padding:10px 0 0;border-top:1px solid #cccccc;text-align:right;font-weight:600;color:#111111;">${formatINRText(order?.total_amount)}</td>
        </tr>
      </tbody>
    </table>
    ${
      addr?.line1
        ? `<p style="margin:16px 0 0;font-size:13px;color:#555555;">
            Delivery address: ${escapeHtml(addr.line1)}, ${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} - ${escapeHtml(addr.pincode)}
          </p>`
        : ''
    }`;

  return wrapTransactionalHtml({
    title: `Your KOVA order ${order?.order_number || ''}`.trim(),
    greeting: `Hi ${order?.customer_name || 'there'},`,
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
  const supportEmail = resolveSupportEmail(payload, env);

  const bodyHtml = `
    <p style="margin:0 0 12px;color:#333333;">
      Your order <strong>${escapeHtml(orderNumber)}</strong> status has been updated to <strong>${escapeHtml(status)}</strong>${dispatchStage ? ` (${escapeHtml(dispatchStage.replace(/_/g, ' '))})` : ''}.
    </p>
    ${
      carrier || tracking
        ? `<p style="margin:0 0 12px;font-size:13px;color:#555555;">
            ${carrier ? `Courier partner: ${escapeHtml(carrier)}<br />` : ''}
            ${tracking ? `Tracking number (AWB): ${escapeHtml(tracking)}` : ''}
          </p>`
        : ''
    }
    ${note ? `<p style="margin:0 0 12px;font-size:13px;color:#555555;">Note: ${escapeHtml(note)}</p>` : ''}`;

  const text = [
    `Hi ${payload?.customer_name || 'there'},`,
    '',
    `Your order ${orderNumber} status has been updated to ${status}${dispatchStage ? ` (${dispatchStage.replace(/_/g, ' ')})` : ''}.`,
    carrier ? `Courier partner: ${carrier}` : '',
    tracking ? `Tracking number (AWB): ${tracking}` : '',
    note ? `Note: ${note}` : '',
    '',
    `View your order status and tax invoice: ${trackUrl}`,
    '',
    'Best regards,',
    'KOVA Studio',
    supportEmail ? `Reply to: ${supportEmail}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Update on your KOVA order ${orderNumber}`,
    html: wrapTransactionalHtml({
      title: `Update on order ${orderNumber}`,
      greeting: `Hi ${payload?.customer_name || 'there'},`,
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
  const supportEmail = resolveSupportEmail({}, env);

  const bodyHtml = `
    <p style="margin:0 0 12px;color:#333333;">
      Your payment of <strong>${escapeHtml(formatINRText(amountInr))}</strong> for order <strong>${escapeHtml(orderNumber || 'KOVA Studio')}</strong> has been confirmed.
    </p>
    <p style="margin:0 0 12px;font-size:13px;color:#555555;">
      Order reference: ${escapeHtml(orderNumber || 'KOVA Studio')}<br />
      Payment ID: ${escapeHtml(paymentId || 'Captured')}
    </p>`;

  const text = [
    `Hi ${customerName || 'there'},`,
    '',
    `Your payment of ${formatINRText(amountInr)} for order ${orderNumber || 'KOVA Studio'} has been confirmed.`,
    `Payment ID: ${paymentId || 'Captured'}`,
    '',
    `View your order status and tax invoice: ${trackUrl}`,
    '',
    'Best regards,',
    'KOVA Studio',
    supportEmail ? `Reply to: ${supportEmail}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Payment receipt for order ${orderNumber || paymentId || 'KOVA Studio'}`,
    html: wrapTransactionalHtml({
      title: `Payment receipt for ${orderNumber || paymentId || 'order'}`,
      greeting: `Hi ${customerName || 'there'},`,
      bodyHtml,
      order: { order_number: orderNumber },
      env,
    }),
    text,
  };
}

export function buildRefundEmail(
  {
    orderNumber = '',
    invoiceNumber = '',
    paymentId = '',
    refundId = '',
    refundAmountInr = 0,
    totalRefundedInr = 0,
    orderTotalInr = 0,
    isFullRefund = true,
    reason = 'Refund processed by KOVA Studio',
    customerName = 'there',
    seller = {},
  },
  env = process.env
) {
  const trackUrl = orderNumber
    ? buildServerAppUrl(`/track-order?order=${encodeURIComponent(orderNumber)}`, env)
    : buildServerAppUrl('/track-order', env);
  const supportEmail = resolveSupportEmail({ seller_snapshot: seller }, env);
  const label = isFullRefund ? 'Full Refund' : 'Partial Refund';
  const remaining = Math.max(0, Number(orderTotalInr || 0) - Number(totalRefundedInr || refundAmountInr || 0));

  const bodyHtml = `
    <p style="margin:0 0 12px;color:#333333;">
      Your <strong>${escapeHtml(label)}</strong> of <strong>${escapeHtml(formatINRText(refundAmountInr))}</strong>${orderNumber ? ` for order <strong>${escapeHtml(orderNumber)}</strong>` : ''} has been initiated.
    </p>
    <p style="margin:0 0 12px;font-size:13px;color:#555555;">
      ${refundId ? `Refund ID: ${escapeHtml(refundId)}<br />` : ''}
      ${paymentId ? `Payment ID: ${escapeHtml(paymentId)}<br />` : ''}
      ${invoiceNumber ? `Invoice: ${escapeHtml(invoiceNumber)}<br />` : ''}
      Refund Type: ${escapeHtml(label)}<br />
      ${!isFullRefund && orderTotalInr > 0 ? `Total Refunded: ${escapeHtml(formatINRText(totalRefundedInr))} · Remaining Balance: ${escapeHtml(formatINRText(remaining))}<br />` : ''}
      Reason: ${escapeHtml(reason || 'Customer refund request')}
    </p>
    <p style="margin:12px 0 0;font-size:13px;color:#555555;">
      Funds are returned to your original payment method within <strong>5–7 business days</strong> depending on your bank or card issuer.
    </p>`;

  const text = [
    `Hi ${customerName || 'there'},`,
    '',
    `Your ${label} of ${formatINRText(refundAmountInr)}${orderNumber ? ` for order ${orderNumber}` : ''} has been initiated.`,
    refundId ? `Refund ID: ${refundId}` : '',
    paymentId ? `Payment ID: ${paymentId}` : '',
    invoiceNumber ? `Invoice: ${invoiceNumber}` : '',
    `Refund Type: ${label}`,
    !isFullRefund && orderTotalInr > 0
      ? `Total Refunded: ${formatINRText(totalRefundedInr)} (Remaining: ${formatINRText(remaining)})`
      : '',
    `Reason: ${reason || 'Customer refund request'}`,
    '',
    'Funds return to your original payment method within 5-7 business days depending on your bank.',
    '',
    `View your order status and tax invoice: ${trackUrl}`,
    '',
    'Best regards,',
    seller?.store_name || 'KOVA Studio',
    supportEmail ? `Reply to: ${supportEmail}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `${label} initiated for ${orderNumber || paymentId || 'your KOVA order'}`,
    html: wrapTransactionalHtml({
      title: `${label} ${orderNumber || refundId || ''}`.trim(),
      greeting: `Hi ${customerName || 'there'},`,
      bodyHtml,
      order: { order_number: orderNumber, seller_snapshot: seller },
      env,
    }),
    text,
  };
}
