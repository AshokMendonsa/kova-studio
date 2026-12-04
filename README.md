<div align="center">

# KOVA Studio

Architectural luxury e-commerce storefront, staff operations workspace, and admin control console built with React, Vite, Tailwind CSS, Stripe, Razorpay, and Supabase.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-111111?style=for-the-badge&logo=vercel&logoColor=white)](https://kova-studio-opal.vercel.app)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#tech-stack)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](#tech-stack)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](#tech-stack)
[![Stripe](https://img.shields.io/badge/Stripe-Elements%20%26%20UPI-635BFF?style=for-the-badge&logo=stripe&logoColor=white)](#overview)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](#tech-stack)

[Live Demo](https://kova-studio-opal.vercel.app) · [Local Run](#local-run) · [Overview](#overview) · [Project Structure](#project-structure)

</div>

---

## Local Run

Copy and run locally in seconds (works out-of-the-box in local demo mode):

```bash
git clone https://github.com/AshokMendonsa/kova-studio.git
cd kova-studio
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Overview

1. **Customer Storefront (`/`, `/shop`, `/product/:slug`, `/checkout`, `/account`)**
   - 110+ curated SKUs with live search, category/brand filters, interactive color/edition swatches (`ProductCard` & `ProductDetailPage`), and variant-aware cart persistence.
   - Indian GST calculation engine (`CGST + SGST` intra-state vs. `IGST` inter-state), zone-based shipping, coupon validation, and printable GST Tax Invoices (`GstInvoiceModal`).
   - Embedded **Stripe Payment Element** (Cards & UPI), **Razorpay** gateway support, interactive local payment terminal, and a minimal SVG completion animation.
2. **Staff Operations (`/staff`)**
   - Granular permission-gated views for **Orders Fulfillment**, **Inventory & Stock** (including full **Add / Edit Product** modal), **Customer Directory**, and **Coupons & Promos**.
3. **Admin Console (`/admin`)**
   - **Overview**, **Products & Variants**, **Categories & Brands**, **Dealers & Suppliers**, **Orders & Invoices**, **Payments & Ledger** (unified transaction history, CSV export, and live Stripe ledger sync), **Customers & Staff RBAC**, **Banners & Content**, **Activity & Alerts**, and **Store & GST Settings**.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Framer Motion, Lucide React, Zustand, React Router v7
- **Backend / APIs:** Vercel Serverless Functions (`/api/*`) + Vite local API middleware
- **Database & Auth:** Supabase (PostgreSQL + RLS + Storage) with automatic local persistence fallback

---

## Project Structure

```text
├── api/
│   ├── _payment-handlers.js        # Server-side Stripe & Razorpay handlers
│   ├── stripe/                     # PaymentIntent, Checkout Session & Ledger endpoints
│   └── razorpay/                   # Order creation & signature verification endpoints
├── src/
│   ├── components/                 # Shared UI, ProductCard, CartDrawer, Payment Modals
│   ├── data/                       # Catalog seeds & store defaults
│   ├── lib/                        # Supabase client & sync helpers
│   ├── pages/
│   │   ├── storefront/             # Home, Shop, ProductDetail, Checkout, Account
│   │   ├── admin/                  # Overview, Products, Payments, Orders, Settings
│   │   └── staff/                  # Fulfillment, Inventory, Customers, Coupons
│   ├── stores/                     # Zustand stores (auth, cart, storeData)
│   └── utils/                      # GST, shipping & coupon engine
├── database_setup.sql              # Idempotent Supabase schema, RLS & seed data
├── vercel.json                     # SPA rewrites preserving /api/* routes
└── vite.config.js                  # Build chunking & local /api/* middleware
```

---

## Build

```bash
npm run build
```
