import React from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  Truck,
  RotateCcw,
  Lock,
  Scale,
} from 'lucide-react';
import { useStoreData } from '../../stores/storeData';
import { formatINR } from '../../utils/commerce';

const POLICY_SECTIONS = [
  { id: 'privacy', label: 'Privacy Policy', icon: Lock },
  { id: 'terms', label: 'Terms of Service', icon: Scale },
  { id: 'shipping', label: 'Shipping & Delivery', icon: Truck },
  { id: 'returns', label: 'Returns & Refunds', icon: RotateCcw },
  { id: 'warranty', label: 'Warranty Policy', icon: ShieldCheck },
  { id: 'gst-billing', label: 'GST & Legal Disclosures', icon: FileText },
];

export function PolicyPage() {
  const { section } = useParams();
  const navigate = useNavigate();
  const storeSettings = useStoreData((s) => s.storeSettings);

  const activeId = POLICY_SECTIONS.some((p) => p.id === section) ? section : 'privacy';
  const legalName = storeSettings.legal_name || 'KOVA Essentials Private Limited';
  const supportEmail = storeSettings.support_email || 'care@kova.studio';
  const supportPhone = storeSettings.support_phone || '+91 80 4120 8890';
  const address =
    storeSettings.business_address || '42 Indiranagar 100 Feet Road, Bengaluru 560038';
  const gstin = storeSettings.gstin || '29AABCK4829L1Z5';
  const freeThreshold = formatINR(storeSettings.free_shipping_threshold ?? 4999);
  const lastUpdated = 'December 31, 2026';

  const renderContent = () => {
    switch (activeId) {
      case 'privacy':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold mb-2">Privacy Policy</h2>
              <p className="text-xs font-mono text-[#6B6B6B]">Last Updated: {lastUpdated}</p>
            </div>
            <p>
              {legalName} (&ldquo;KOVA Studio&rdquo;) collects only the minimum personal data
              required to process orders, issue GST-compliant invoices, deliver shipments, and
              provide warranty support.
            </p>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">1. Information We Collect</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-[#6B6B6B]">
                <li>Account &amp; identity details: full name, email address, and phone number.</li>
                <li>Delivery details: shipping address, city, state (used for GST tax regime), and 6-digit pincode.</li>
                <li>Optional B2B billing details: company legal name and 15-character GSTIN.</li>
                <li>Order history, invoice snapshots, support tickets, and saved preferences (e.g., light/dark mode theme).</li>
              </ul>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">2. Payment Data Security</h3>
              <p className="text-[#6B6B6B]">
                We <strong>never</strong> store raw card numbers, CVVs, UPI PINs, or netbanking
                passwords on KOVA servers. All online transactions are processed through PCI-DSS
                compliant gateways (<strong>Razorpay</strong> and <strong>Stripe</strong>) over
                TLS/HTTPS encryption with server-side HMAC signature verification.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">3. Authentication &amp; Storage</h3>
              <p className="text-[#6B6B6B]">
                Authentication uses PKCE OAuth and hashed credentials managed via Supabase Auth.
                Role-Based Access Control (RBAC) and PostgreSQL Row-Level Security (RLS) restrict
                access so customers can only view their own orders and invoices.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">4. Your Rights &amp; Data Requests</h3>
              <p className="text-[#6B6B6B]">
                You may update your profile, export order invoices, or request account deletion at
                any time by emailing{' '}
                <span className="font-mono text-[#111111]">{supportEmail}</span>. Note that GST
                invoice records must be retained per Indian statutory tax retention laws (8 years).
              </p>
            </section>
          </div>
        );

      case 'terms':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold mb-2">Terms of Service</h2>
              <p className="text-xs font-mono text-[#6B6B6B]">Last Updated: {lastUpdated}</p>
            </div>
            <p>
              By accessing or ordering from KOVA Studio, you agree to the transparent commercial
              terms outlined below.
            </p>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">1. Pricing, GST &amp; Order Acceptance</h3>
              <p className="text-[#6B6B6B]">
                All prices displayed on the storefront are in Indian Rupees (INR) and indicate
                whether GST is inclusive or exclusive. Before payment capture, our server validates
                authoritative unit prices, coupon eligibility, tax slabs (0%–28%), and live stock
                availability. An order is accepted once payment is verified or COD is confirmed.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">2. Stock &amp; Pricing Errors</h3>
              <p className="text-[#6B6B6B]">
                In the rare event of a simultaneous checkout or catalog error resulting in
                unavailable stock, KOVA Studio will notify you promptly and initiate a 100% refund
                to your original payment method.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">3. Intellectual Property</h3>
              <p className="text-[#6B6B6B]">
                KOVA brand marks, UI copy, hardware industrial specifications, and editorial
                content belong to {legalName} and may not be reproduced commercially without
                written consent.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">4. Governing Law &amp; Jurisdiction</h3>
              <p className="text-[#6B6B6B]">
                These terms are governed by the laws of India, including the Consumer Protection
                Act, 2019 and Information Technology Act, 2000. Any disputes fall under the
                exclusive jurisdiction of competent courts in {storeSettings.store_state || 'Karnataka'}, India.
              </p>
            </section>
          </div>
        );

      case 'shipping':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold mb-2">Shipping &amp; Delivery Policy</h2>
              <p className="text-xs font-mono text-[#6B6B6B]">Last Updated: {lastUpdated}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 border border-[#E5E5E0] bg-[#FAF9F6] space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  Standard Insured Ground
                </p>
                <p className="text-base font-semibold">3–5 Business Days</p>
                <p className="text-xs text-[#6B6B6B]">
                  FREE above {freeThreshold}. Zone rates apply below threshold.
                </p>
              </div>
              <div className="p-4 border border-[#E5E5E0] bg-[#FAF9F6] space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B6B6B]">
                  Express Air Priority
                </p>
                <p className="text-base font-semibold">1–2 Business Days</p>
                <p className="text-xs text-[#6B6B6B]">
                  Priority air rate: {formatINR(storeSettings.express_shipping_rate ?? 399)} flat.
                </p>
              </div>
            </div>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Dispatch &amp; Tracking</h3>
              <p className="text-[#6B6B6B]">
                Orders placed before 2:00 PM IST typically dispatch within 24–48 business hours
                after quality inspection. Once shipped, your courier partner name and AWB tracking
                number are emailed automatically and updated live on{' '}
                <Link to="/track-order" className="underline text-[#111111]">
                  /track-order
                </Link>
                .
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Damaged or Missing Parcels</h3>
              <p className="text-[#6B6B6B]">
                All shipments are transit-insured. If a parcel arrives visibly tampered with or
                damaged, photograph the outer box and contents within 48 hours of delivery and
                contact <span className="font-mono text-[#111111]">{supportEmail}</span> for a
                priority replacement.
              </p>
            </section>
          </div>
        );

      case 'returns':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold mb-2">
                Returns, Refunds &amp; Cancellations
              </h2>
              <p className="text-xs font-mono text-[#6B6B6B]">Last Updated: {lastUpdated}</p>
            </div>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">1. Cancellations Before Dispatch</h3>
              <p className="text-[#6B6B6B]">
                Orders may be cancelled for a 100% refund at any time before status moves to{' '}
                <strong>Shipped</strong>. Contact support with your order number immediately for
                rapid cancellation.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">2. 14-Day Return &amp; Replacement Window</h3>
              <p className="text-[#6B6B6B]">
                Unopened or unused studio objects with original packaging, manuals, and accessories
                may be returned within <strong>14 calendar days</strong> of delivery. Defective or
                incorrect items qualify for free reverse pickup and immediate replacement or full
                refund.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">3. Refund Processing &amp; Timeline</h3>
              <p className="text-[#6B6B6B]">
                Both full and partial refunds are issued directly back to the original payment
                method via <strong>Razorpay</strong> or <strong>Stripe</strong>. A written refund
                confirmation email containing your Refund ID, Payment ID, and refunded amount is
                sent automatically. Banks typically credit funds within{' '}
                <strong>5–7 business days</strong>.
              </p>
            </section>
          </div>
        );

      case 'warranty':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold mb-2">Warranty &amp; Service Policy</h2>
              <p className="text-xs font-mono text-[#6B6B6B]">Last Updated: {lastUpdated}</p>
            </div>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">2-Year Studio Hardware Warranty</h3>
              <p className="text-[#6B6B6B]">
                Every KOVA object carries a <strong>2-year limited warranty</strong> from the
                original GST invoice date covering manufacturing faults, GaN/electronic driver
                failures, acoustic driver imbalance, LED flicker, YKK zipper failure, and
                structural defects under normal use.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">What Is Not Covered</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-[#6B6B6B]">
                <li>Physical impact damage, drops, or liquid exposure beyond rated IP specs.</li>
                <li>Power-surge damage caused by uncertified third-party chargers or adapters.</li>
                <li>Natural patina on full-grain leather, brass, or raw wood finishes.</li>
                <li>Unauthorized repairs or opening sealed hardware enclosures.</li>
              </ul>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">How to File a Claim</h3>
              <p className="text-[#6B6B6B]">
                Log into <Link to="/account" className="underline text-[#111111]">/account</Link>,
                download your immutable GST invoice, and email{' '}
                <span className="font-mono text-[#111111]">{supportEmail}</span> with your order
                number, brief issue description, and a short photo/video. Standard resolution SLA
                is <strong>3–5 business days</strong>.
              </p>
            </section>
          </div>
        );

      case 'gst-billing':
      default:
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold mb-2">
                GST Billing &amp; Legal Seller Disclosures
              </h2>
              <p className="text-xs font-mono text-[#6B6B6B]">
                Consumer Protection (E-Commerce) Rules, 2020 · Updated {lastUpdated}
              </p>
            </div>
            <div className="border border-[#E5E5E0] bg-[#FAF9F6] divide-y divide-[#E5E5E0] text-xs">
              <div className="p-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="font-mono uppercase text-[#6B6B6B]">Legal Entity Name</span>
                <span className="font-medium text-[#111111]">{legalName}</span>
              </div>
              <div className="p-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="font-mono uppercase text-[#6B6B6B]">GSTIN</span>
                <span className="font-mono text-[#111111]">{gstin}</span>
              </div>
              <div className="p-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="font-mono uppercase text-[#6B6B6B]">Registered Office</span>
                <span className="text-[#111111] sm:text-right">{address}</span>
              </div>
              <div className="p-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="font-mono uppercase text-[#6B6B6B]">Grievance &amp; Support Email</span>
                <span className="font-mono text-[#111111]">{supportEmail}</span>
              </div>
              <div className="p-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="font-mono uppercase text-[#6B6B6B]">Support Phone</span>
                <span className="font-mono text-[#111111]">{supportPhone}</span>
              </div>
            </div>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Tax Regime &amp; Immutable Invoices</h3>
              <p className="text-[#6B6B6B]">
                Intra-state orders within <strong>{storeSettings.store_state || 'Karnataka'}</strong>{' '}
                apply split <strong>CGST + SGST</strong>. Inter-state orders apply{' '}
                <strong>IGST</strong>. Every invoice freezes the seller and buyer snapshot at the
                moment of purchase so future profile or address changes never alter past tax records.
              </p>
            </section>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Grievance Redressal SLA</h3>
              <p className="text-[#6B6B6B]">
                We acknowledge customer grievances within <strong>48 hours</strong> and resolve
                eligible escalations within <strong>30 days</strong> in accordance with the
                Consumer Protection (E-Commerce) Rules, 2020.
              </p>
            </section>
          </div>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="border-b border-[#E5E5E0] pb-6 mb-8">
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B6B6B] hover:text-[#111111] mb-3"
        >
          <ArrowLeft className="w-3 h-3" /> Back to Storefront
        </Link>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-1">
          Transparency &amp; Consumer Compliance
        </p>
        <h1 className="text-3xl font-semibold">Legal &amp; Studio Policies</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <nav
          aria-label="Policy sections"
          className="lg:col-span-3 flex lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-2 lg:pb-0 lg:sticky lg:top-24"
        >
          {POLICY_SECTIONS.map((item) => {
            const Icon = item.icon;
            const active = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/policies/${item.id}`)}
                className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#6B6B6B] border-[#E5E5E0] hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <article className="lg:col-span-9 bg-white border border-[#E5E5E0] p-6 sm:p-10 text-sm leading-relaxed">
          {renderContent()}
        </article>
      </div>
    </div>
  );
}

export default PolicyPage;
