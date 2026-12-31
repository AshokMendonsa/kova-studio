import React from 'react';
import { Link } from 'react-router-dom';
import { KovaLogo } from './KovaLogo';
import { useStoreData } from '../stores/storeData';

export function Footer() {
  const storeSettings = useStoreData((s) => s.storeSettings);

  return (
    <footer className="bg-white border-t border-[#E5E5E0] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <KovaLogo variant="full" />
          <p className="text-xs text-[#6B6B6B] leading-relaxed max-w-xs">
            Functional hyper-minimalism for modern workspaces, daily carry, and personal
            acoustics. Designed with precision tolerances.
          </p>
          <p className="font-mono text-[11px] text-[#6B6B6B]">
            GSTIN: {storeSettings.gstin}
          </p>
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-4">
            Objects
          </p>
          <ul className="space-y-2.5 text-xs">
            <li>
              <Link to="/shop" className="hover:underline">
                Shop All
              </Link>
            </li>
            <li>
              <Link to="/shop?category=workspace" className="hover:underline">
                Workspace
              </Link>
            </li>
            <li>
              <Link to="/shop?category=tech" className="hover:underline">
                Tech &amp; Power
              </Link>
            </li>
            <li>
              <Link to="/shop?category=carry" className="hover:underline">
                Everyday Carry
              </Link>
            </li>
            <li>
              <Link to="/shop?category=lighting" className="hover:underline">
                Lighting &amp; Audio
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-4">
            Client Services
          </p>
          <ul className="space-y-2.5 text-xs text-[#6B6B6B]">
            <li>
              <Link to="/track-order" className="text-[#111111] hover:underline">
                Track Order &amp; Shipment
              </Link>
            </li>
            <li>
              <Link to="/account" className="text-[#111111] hover:underline">
                Account &amp; Orders
              </Link>
            </li>
            <li>
              <Link to="/checkout" className="text-[#111111] hover:underline">
                Checkout &amp; GST Invoices
              </Link>
            </li>
            <li>Complimentary shipping over ₹{storeSettings.free_shipping_threshold}</li>
            <li>2-Year Studio Hardware Warranty</li>
          </ul>
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#6B6B6B] mb-4">
            Studio Contact
          </p>
          <ul className="space-y-2 text-xs text-[#6B6B6B]">
            <li className="text-[#111111] font-medium">{storeSettings.legal_name}</li>
            <li>{storeSettings.support_email}</li>
            <li className="font-mono">{storeSettings.support_phone}</li>
            <li>Origin: {storeSettings.store_state}, India</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E5E5E0] px-4 sm:px-6 lg:px-8 pr-16 sm:pr-16 lg:pr-16 py-5 max-w-7xl mx-auto flex flex-col gap-3 text-[11px] font-mono text-[#6B6B6B]">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2 text-[10px] uppercase tracking-[0.08em]">
          <Link to="/policies/privacy" className="hover:text-[#111111] hover:underline">
            Privacy
          </Link>
          <Link to="/policies/terms" className="hover:text-[#111111] hover:underline">
            Terms
          </Link>
          <Link to="/policies/shipping" className="hover:text-[#111111] hover:underline">
            Shipping
          </Link>
          <Link to="/policies/returns" className="hover:text-[#111111] hover:underline">
            Returns &amp; Refunds
          </Link>
          <Link to="/policies/warranty" className="hover:text-[#111111] hover:underline">
            Warranty
          </Link>
          <Link to="/policies/gst-billing" className="hover:text-[#111111] hover:underline">
            GST &amp; Legal
          </Link>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-[#E5E5E0]">
          <span>© {new Date().getFullYear()} KOVA STUDIO. ALL RIGHTS RESERVED.</span>
          <div className="flex items-center gap-4">
            <Link to="/staff" className="hover:text-[#111111]">
              Staff Portal
            </Link>
            <Link to="/admin" className="hover:text-[#111111]">
              Admin Console
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
