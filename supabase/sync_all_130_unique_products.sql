-- KOVA Studio: Sync ALL 130 Pro Products & Eliminate ALL Live Duplicate Images
-- 1. Fixes all 190 duplicate image references on the existing 110 live Supabase products
-- 2. Adds 20 brand-new pro-level products (4 per category, 100% unique verified images)
-- Safe & idempotent: preserves existing order history/UUIDs via ON CONFLICT (slug) DO UPDATE.

BEGIN;

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-monolith-gan-100w', 'KV-TCH-100', 'Monolith GaN 100W Charger', '4-Port Anodized Aluminum Desktop Power Station', 'Machined from a single billet of bead-blasted aluminum, the Monolith GaN 100W delivers silent, thermally balanced fast charging across three USB-C PD 3.1 ports and one USB-A port. Engineered to replace bulky plastic bricks on minimalist desks.', 'tech', 5499, 6499, '8504', 18, 28, true, true, '["https://images.unsplash.com/photo-1709236709044-159f627b7971?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1709236709044-159f627b7971?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Total Output","value":"100W GaN III Dynamic Allocation"},{"label":"Ports","value":"3× USB-C (PD 3.1 / PPS), 1× USB-A"},{"label":"Input","value":"100–240V ~ 50/60Hz (BIS Certified)"},{"label":"Dimensions","value":"82 × 54 × 29 mm · 215 g"}]'::jsonb, '6061-T6 Bead-Blasted Aluminum, Flame-Retardant Polycarbonate Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-atelier-desk-mat', 'KV-WRK-201', 'Atelier Merino Felt Desk Mat', 'Acoustic Wool & Vegetable-Tanned Leather Edge', 'Hand-cut from 4mm German Merino wool felt with a recessed vegetable-tanned saddle leather pen channel. Dampens mechanical keyboard acoustics while establishing a warm visual boundary across your workspace.', 'workspace', 3499, 3999, '5602', 12, 42, true, true, '["https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Charcoal Heather","hex":"#2F2F2D","sku_suffix":"CHR","image":"https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Dimensions","value":"900 × 400 × 4 mm"},{"label":"Backing","value":"Micro-Dot Natural Rubber Anti-Slip"},{"label":"Care","value":"Spot clean with cold water; lint roll"}]'::jsonb, '100% Merino Wool Felt (OEKO-TEX), Full-Grain Vegetable-Tanned Leather'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-axis-monitor-riser', 'KV-WRK-204', 'Axis Dual-Tier Monitor Shelf', 'Solid Smoked Oak & Powder-Coated Steel', 'Elevates displays 110mm to natural eye level while creating tucked architectural storage underneath for keyboards, audio interfaces, and notebooks. Micro-cork feet protect delicate desk finishes.', 'workspace', 8999, NULL, '9403', 18, 11, true, true, '["https://images.unsplash.com/photo-1522591755584-8ef01cdf743b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Oak / Black","hex":"#4A3B32","sku_suffix":"OAK","image":"https://images.unsplash.com/photo-1522591755584-8ef01cdf743b?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Dimensions","value":"1120 × 230 × 110 mm"},{"label":"Load Capacity","value":"Up to 35 kg static load"},{"label":"Under-Shelf Bay","value":"Hidden aluminum tray for 14\" laptop"}]'::jsonb, 'FSC-Certified Solid European Oak, 3mm Cold-Rolled Steel, Natural Cork'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-transit-sling-6l', 'KV-CRY-301', 'Transit Modular Sling 6L', '1680D Ballistic Cordura® & Fidlock® V-Buckle', 'Designed for frictionless city movement. Features a suspended micro-fleece tablet sleeve (up to 11"), weather-sealed YKK AquaGuard zippers, and a magnetic Fidlock quick-release strap.', 'carry', 6299, 6999, '4202', 18, 19, true, true, '["https://images.unsplash.com/photo-1794843620165-04dd6c3be5bf?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Obsidian Black","hex":"#111111","sku_suffix":"BLK","image":"https://images.unsplash.com/photo-1794843620165-04dd6c3be5bf?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Volume","value":"6 Liters · 320 × 180 × 110 mm"},{"label":"Weight","value":"480 g empty"},{"label":"Hardware","value":"Fidlock® V-Buckle & YKK® AquaGuard"}]'::jsonb, '1680D Recycled Ballistic Nylon, Ripstop Rip-Liner, Anodized Aluminum Hardware'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-reference-anc-headphones', 'KV-AUD-401', 'Reference Studio ANC Headphones', '40mm Beryllium Drivers · 48h Battery', 'Tuned for zero listener fatigue during deep work. Combines hybrid adaptive noise cancellation with lambskin memory-foam cushions and physical machined knurled dials—zero touch-panel misfires.', 'audio', 18999, 21999, '8518', 18, 7, true, false, '["https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2A2A2A","sku_suffix":"GRP","image":"https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Drivers","value":"40mm Custom Beryllium-Coated Dynamic"},{"label":"Codecs","value":"LDAC, aptX Adaptive, AAC, USB-C Lossless"},{"label":"Battery","value":"48 hrs ANC On · 10 min charge = 5 hrs"}]'::jsonb, 'Spring Steel Headband, CNC Aluminum Cups, Perforated Lambskin'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-halo-architectural-lamp', 'KV-LGT-501', 'Halo Cantilever Desk Lamp', 'CRI 97+ Asymmetric Optics · Stepless Rotary Dimmer', 'Precision-balanced cantilever arm casts a wide, glare-free beam exclusively onto your desk surface—eliminating monitor reflections. Weighted cast-iron base includes a solid brass rotary dimmer.', 'lighting', 11499, NULL, '9405', 18, 14, true, false, '["https://images.unsplash.com/photo-1774647002012-cecc8b78b2cc?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Black","hex":"#141414","sku_suffix":"BLK","image":"https://images.unsplash.com/photo-1774647002012-cecc8b78b2cc?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Color Rendering","value":"Ra > 97 Full-Spectrum LED"},{"label":"Color Temp","value":"2700K Warm – 5000K Daylight Stepless"},{"label":"Luminance","value":"950 lm Asymmetric Cut-off"}]'::jsonb, 'Extruded Aluminum Arm, Powder-Coated Cast Iron Base, Optical PMMA Diffuser'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-nomad-laptop-sleeve', 'KV-CRY-305', 'Nomad Magnetic Laptop Folio 14"', 'Waxed Canvas & Recycled Microsuede Interior', 'Zipper-free magnetic closure eliminates accidental aluminum scratches when sliding your laptop in or out. Ultra-slim 6mm profile slips cleanly into backpacks or stands alone as a minimalist document folio.', 'carry', 2999, 3499, '4202', 18, 34, false, false, '["https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Canvas / Tan","hex":"#B8A895","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Compatibility","value":"14\" MacBook Pro / 13–14\" Ultrabooks"},{"label":"Closure","value":"Concealed Neodymium Magnetic Strip"},{"label":"Padding","value":"3mm High-Density EVA Impact Foam"}]'::jsonb, 'Dry-Waxed Organic Cotton Canvas, Recycled Microsuede Lining'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-tactile-thunderbolt-dock', 'KV-TCH-108', 'Tactile 11-in-1 Thunderbolt 4 Dock', '40Gbps Bandwidth · Dual 4K60Hz · 96W Host Charging', 'Single-cable studio connectivity housed in a finned passive-cooling aluminum chassis. No noisy internal fans—engineered to sit silently beside high-precision audio monitors.', 'tech', 14999, 16999, '8471', 18, 4, false, false, '["https://images.unsplash.com/photo-1616578273577-5d54546f4dec?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Slate Aluminum","hex":"#8F8E89","sku_suffix":"SLT","image":"https://images.unsplash.com/photo-1616578273577-5d54546f4dec?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Downstream","value":"3× TB4, 3× USB-A 10Gbps, SD 4.0 UHS-II"},{"label":"Network","value":"2.5GbE RJ45 Ethernet + 3.5mm Combo Audio"},{"label":"Power Delivery","value":"96W Upstream Host Charge"}]'::jsonb, 'CNC Finned Aluminum Enclosure, Braided 0.8m TB4 Cable Included'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-precision-titanium-pen', 'KV-WRK-209', 'Machined Grade-5 Titanium Pen', 'Bolt-Action Mechanism · Schmidt P900 Refill', 'Turned to ±0.02mm tolerances from Grade-5 Ti-6Al-4V titanium with a satisfying single-fluid J-slot bolt action. Zero springs exposed, balanced slightly forward for effortless longhand notes.', 'workspace', 4299, NULL, '9608', 12, 23, false, false, '["https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Stonewashed Ti","hex":"#8F8E89","sku_suffix":"TIT","image":"https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Length / Diameter","value":"136 mm × 10.2 mm"},{"label":"Weight","value":"31 g"},{"label":"Refill","value":"Parker-style G2 / Schmidt EasyFlow 9000"}]'::jsonb, 'Grade-5 Ti-6Al-4V Titanium, Phosphor Bronze Bolt Carrier'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-solstice-field-bottle', 'KV-CRY-312', 'Solstice Vacuum Vessel 650ml', '18/8 Medical-Grade Steel · Matte Ceramic Coating', 'Double-wall copper-lined vacuum insulation maintains cold hydration for 24 hours or pour-over coffee for 12 hours without metallic aftertaste. Fits standard backpack side sleeves and automotive cup holders.', 'carry', 2199, 2499, '9617', 18, 56, false, false, '["https://images.unsplash.com/photo-1586277419671-f34cf56500a0?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1586277419671-f34cf56500a0?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Capacity","value":"650 ml / 22 oz"},{"label":"Thermal Rating","value":"24h Cold · 12h Hot"},{"label":"Weight","value":"310 g"}]'::jsonb, '18/8 Food-Grade Stainless Steel, BPA-Free Silicone Gasket, Powder Finish'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'monolith-vertical-laptop-dock-11', 'KV-WRK-601', 'Monolith Vertical Laptop Dock', 'Weighted CNC Aluminum Upright Stand', 'Monolith Vertical Laptop Dock (Weighted CNC Aluminum Upright Stand) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 3999, 4599, '9403', 18, 5, true, true, '["https://images.unsplash.com/photo-1613734661939-9bd1f5f83644?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1613734661939-9bd1f5f83644?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-601"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kanso-oak-wrist-rest-12', 'KV-WRK-602', 'Kanso Oak Wrist Rest', 'Ergonomic 65% / 75% Mechanical Keyboard Support', 'Kanso Oak Wrist Rest (Ergonomic 65% / 75% Mechanical Keyboard Support) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 2499, NULL, '9403', 18, 56, true, false, '["https://images.unsplash.com/photo-1632079003110-d694908500da?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1632079003110-d694908500da?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-602"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'linear-magnetic-cable-bar-13', 'KV-WRK-603', 'Linear Magnetic Cable Bar', 'Self-Adhesive Steel Desk Channel + 4 Anchors', 'Linear Magnetic Cable Bar (Self-Adhesive Steel Desk Channel + 4 Anchors) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1799, NULL, '9403', 18, 21, false, false, '["https://images.unsplash.com/photo-1510519138101-570d1dca3d66?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1510519138101-570d1dca3d66?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-603"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'atelier-valet-catchall-tray-14', 'KV-WRK-604', 'Atelier Valet Catchall Tray', 'Milled Aluminum & Microsuede Lined Organizer', 'Atelier Valet Catchall Tray (Milled Aluminum & Microsuede Lined Organizer) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 2899, 3334, '9403', 18, 31, false, false, '["https://images.unsplash.com/photo-1575015156102-3cfa86239f92?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Brushed Slate","hex":"#8F8E89","sku_suffix":"SLT","image":"https://images.unsplash.com/photo-1575015156102-3cfa86239f92?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-604"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'axis-single-monitor-arm-15', 'KV-WRK-605', 'Axis Single Monitor Arm', 'Gas-Spring Articulated VESA Mount', 'Axis Single Monitor Arm (Gas-Spring Articulated VESA Mount) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 9499, NULL, '9403', 18, 41, false, false, '["https://images.unsplash.com/photo-1662018109594-2b34b609fb57?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Alabaster","hex":"#EFECE6","sku_suffix":"ALB","image":"https://images.unsplash.com/photo-1662018109594-2b34b609fb57?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-605"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'nordic-acoustic-desk-divider-16', 'KV-WRK-606', 'Nordic Acoustic Desk Divider', '12mm Compressed PET Felt Privacy Screen', 'Nordic Acoustic Desk Divider (12mm Compressed PET Felt Privacy Screen) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 4499, NULL, '9403', 18, 51, false, false, '["https://images.unsplash.com/photo-1603025832572-c5ba1fb6be8b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Oak","hex":"#4A3B32","sku_suffix":"OAK","image":"https://images.unsplash.com/photo-1603025832572-c5ba1fb6be8b?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-606"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'studio-headphone-arc-stand-17', 'KV-WRK-607', 'Studio Headphone Arc Stand', 'Bent Anodized Aluminum & Silicone Cradle', 'Studio Headphone Arc Stand (Bent Anodized Aluminum & Silicone Cradle) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 3299, 3794, '9403', 18, 16, false, false, '["https://images.unsplash.com/photo-1575318634028-6a0cfcb60c59?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1575318634028-6a0cfcb60c59?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-607"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'grid-architectural-desk-pad-18', 'KV-WRK-608', 'Grid Architectural Desk Pad', 'Full-Grain Matte Leather 800×400mm Blotter', 'Grid Architectural Desk Pad (Full-Grain Matte Leather 800×400mm Blotter) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 4999, NULL, '9403', 18, 26, false, false, '["https://images.unsplash.com/photo-1679666600450-827f3486b4b3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Space Charcoal","hex":"#1F1F1F","sku_suffix":"CHR","image":"https://images.unsplash.com/photo-1679666600450-827f3486b4b3?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-608"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'tactile-rotary-macro-pad-19', 'KV-WRK-609', 'Tactile Rotary Macro Pad', 'QMK/VIA Programmable CNC Aluminum Knob Deck', 'Tactile Rotary Macro Pad (QMK/VIA Programmable CNC Aluminum Knob Deck) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 5999, NULL, '9403', 18, 36, false, false, '["https://images.unsplash.com/photo-1617096819670-6de2869bbd2e?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Raw Silver","hex":"#C8C8C2","sku_suffix":"SLV","image":"https://images.unsplash.com/photo-1617096819670-6de2869bbd2e?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-609"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'horizon-brass-scale-ruler-20', 'KV-WRK-610', 'Horizon Brass Scale Ruler', 'Solid Unlacquered 300mm Metric Drafting Scale', 'Horizon Brass Scale Ruler (Solid Unlacquered 300mm Metric Drafting Scale) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1599, 1839, '9403', 18, 5, false, false, '["https://images.unsplash.com/photo-1505308843978-ea2cb9913b44?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Ceramic White","hex":"#F3F1EC","sku_suffix":"WHT","image":"https://images.unsplash.com/photo-1505308843978-ea2cb9913b44?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-610"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'modular-pen-tool-cup-21', 'KV-WRK-611', 'Tactile Wireless Split Mouse', 'CNC Magnesium Shell · Mag-Wheel & USB-C Dual Mode', 'Sculpted from featherweight die-cast magnesium alloy with silent Omron optical switches and an electromagnetic scroll wheel for multi-hour CAD, code, and studio navigation.', 'workspace', 1499, NULL, '9403', 18, 56, false, false, '["https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Space Charcoal","hex":"#1F1F1F","sku_suffix":"CHR","image":"https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-611"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'vesper-laptop-riser-pro-22', 'KV-WRK-612', 'Vesper Laptop Riser Pro', 'Collapsible 15° Angled Cooling Elevation Frame', 'Vesper Laptop Riser Pro (Collapsible 15° Angled Cooling Elevation Frame) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 3699, NULL, '9403', 18, 21, false, false, '["https://images.unsplash.com/photo-1624505134344-a0a96e34e2c2?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Oak","hex":"#4A3B32","sku_suffix":"OAK","image":"https://images.unsplash.com/photo-1624505134344-a0a96e34e2c2?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-612"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'index-business-card-block-23', 'KV-WRK-613', 'Index Quartz Studio Desk Clock', 'Brushed Anodized Frame · Silent Sweep Movement', 'Machined square aluminum case housing a silent high-contrast Swiss sweep quartz movement—designed to anchor deep-focus Pomodoro blocks without digital notifications.', 'workspace', 1299, 1494, '9403', 18, 31, false, false, '["https://images.unsplash.com/photo-1746719799068-381f36a8ecc4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2F2F2D","sku_suffix":"GRP","image":"https://images.unsplash.com/photo-1746719799068-381f36a8ecc4?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-613"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'folio-a5-hardcover-grid-book-24', 'KV-WRK-614', 'Folio A5 Hardcover Grid Book', '120gsm Munken Cream Thread-Bound Journal', 'Folio A5 Hardcover Grid Book (120gsm Munken Cream Thread-Bound Journal) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 1199, NULL, '9403', 18, 41, false, false, '["https://images.unsplash.com/photo-1672338099451-f9f7c11a02a4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Alabaster","hex":"#EFECE6","sku_suffix":"ALB","image":"https://images.unsplash.com/photo-1672338099451-f9f7c11a02a4?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-614"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'orbit-under-desk-cable-tray-25', 'KV-WRK-615', 'Orbit Aluminum Trackpad', 'Edge-to-Edge Etched Glass · Multi-Touch Gesture Surface', 'Ultra-low-profile micro-etched frosted glass surface over four force-sensing piezoelectric corners for effortless canvas panning and timeline scrubbing.', 'workspace', 2699, NULL, '9403', 18, 51, false, false, '["https://images.unsplash.com/photo-1677019758488-ca44c974ef62?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1677019758488-ca44c974ef62?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-615"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'slate-stone-coaster-set-4x-26', 'KV-WRK-616', 'Slate Stone & Oak Desk Plinth', 'Natural Honed Stone · Cork-Lined Everyday Vessel Base', 'CNC-honed natural slate and timber catchall coasters engineered to insulate ceramic vessels and prevent condensation rings on wooden desks.', 'workspace', 999, 1149, '9403', 18, 16, false, false, '["https://images.unsplash.com/photo-1683383277379-644816d886e2?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2F2F2D","sku_suffix":"GRP","image":"https://images.unsplash.com/photo-1683383277379-644816d886e2?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-616"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'frame-magnetic-memo-rail-27', 'KV-WRK-617', 'Frame Solid Oak Desk Rail', 'Modular Angled Display & Tablet Channel · Micro-Cork Base', 'Milled from solid European oak to hold tablets, brass scales, and daily studio cards at a fixed ergonomic angle beside your mechanical keyboard.', 'workspace', 2199, NULL, '9403', 18, 26, false, false, '["https://images.unsplash.com/photo-1625461291092-13d0c45608b3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1625461291092-13d0c45608b3?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-617"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'studio-paper-document-tray-28', 'KV-WRK-618', 'Studio Ceramic Pour-Over Desk Mug', 'Raw Matte Stoneware · Hand-Finished Tactile Rim (300ml)', 'Thick-walled matte ceramic studio cup that retains thermal warmth beside mechanical keyboards with a balanced foot ring.', 'workspace', 3899, NULL, '9403', 18, 36, false, false, '["https://images.unsplash.com/photo-1611096002616-763f16ef15f3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1611096002616-763f16ef15f3?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-618"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'precision-switch-keycap-kit-29', 'KV-WRK-619', 'Precision 75% Gasket Mech Keyboard', 'Hot-Swappable PBT · CNC Aluminum & Acoustic Poron', 'Compact 75% wireless mechanical keyboard featuring triple-mode connectivity, double-shot matte PBT keycaps, and damped gasket-mount flex for crisp neutral acoustics.', 'workspace', 1899, 2184, '9403', 18, 5, false, false, '["https://images.unsplash.com/photo-1561112078-7d24e04c3407?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Brushed Slate","hex":"#8F8E89","sku_suffix":"SLT","image":"https://images.unsplash.com/photo-1561112078-7d24e04c3407?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-619"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'drafting-mechanical-pencil-0-5-30', 'KV-WRK-620', 'Drafting Mechanical Pencil 0.5', 'Knurled Brass Grip & Zero-Play Chuck', 'Drafting Mechanical Pencil 0.5 (Knurled Brass Grip & Zero-Play Chuck) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'workspace', 2299, NULL, '9403', 18, 56, false, false, '["https://images.unsplash.com/photo-1677064061401-f77f966ff8a1?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Alabaster","hex":"#EFECE6","sku_suffix":"ALB","image":"https://images.unsplash.com/photo-1677064061401-f77f966ff8a1?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · WORKSPACE"},{"label":"SKU Base","value":"KV-WRK-620"},{"label":"HSN / Tax","value":"HSN 9403 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'flux-gan-65w-travel-block-31', 'KV-TCH-601', 'Flux GaN 65W Pocket Wall Charger', 'Foldable Dual USB-C PD 3.0 · Compact Studio Edition', 'Ultra-compact gallium-nitride power adapter featuring foldable prongs and smart dual-port PD negotiation for laptops, tablets, and phones on the move.', 'tech', 3299, 3794, '8504', 18, 5, true, true, '["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-601"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'titan-gan-140w-studio-brick-32', 'KV-TCH-602', 'Titan GaN 140W Desktop Power Brick', 'PD 3.1 EPR Fast Power · Weighted Desk Footprint', 'High-wattage GaN studio supply delivering full 140W PD 3.1 output alongside secondary low-heat accessory rails for workstation laptops and cameras.', 'tech', 7499, NULL, '8504', 18, 16, true, false, '["https://images.unsplash.com/photo-1683736843989-2551f0f0f760?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2F2F2D","sku_suffix":"GRP","image":"https://images.unsplash.com/photo-1683736843989-2551f0f0f760?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-602"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kevlar-240w-usb-c-cable-2m-33', 'KV-TCH-603', 'Kevlar 240W USB-C Cable (2m)', 'E-Marker Chip · Anodized Aluminum Collars', 'Kevlar 240W USB-C Cable (2m) (E-Marker Chip · Anodized Aluminum Collars) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 1499, NULL, '8504', 18, 26, false, false, '["https://images.unsplash.com/photo-1666154250453-9b043e9d22da?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Moss Matte","hex":"#465D4E","sku_suffix":"MOS","image":"https://images.unsplash.com/photo-1666154250453-9b043e9d22da?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-603"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'halo-qi2-magsafe-stand-34', 'KV-TCH-604', 'Halo Qi2 MagSafe Stand', '15W Weighted Aluminum Desk Charger Dock', 'CNC-turned weighted aluminum pedestal holding smartphones at an ergonomic StandBy viewing angle with certified 15W Qi2 magnetic fast charging.', 'tech', 4999, 5749, '8504', 18, 36, false, false, '["https://images.unsplash.com/photo-1615526675379-50776f38b087?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1615526675379-50776f38b087?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-604"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'vault-m-2-nvme-enclosure-35', 'KV-TCH-605', 'Vault M.2 NVMe Enclosure', '10Gbps Tool-Free Finned Aluminum SSD Case', 'Vault M.2 NVMe Enclosure (10Gbps Tool-Free Finned Aluminum SSD Case) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 3499, NULL, '8504', 18, 46, false, false, '["https://images.unsplash.com/photo-1784024130733-980c3998b864?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Brushed Slate","hex":"#8F8E89","sku_suffix":"SLT","image":"https://images.unsplash.com/photo-1784024130733-980c3998b864?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-605"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'pulse-7-in-1-usb-c-hub-mini-36', 'KV-TCH-606', 'Pulse 7-in-1 USB-C Hub Mini', '4K60 HDMI · 100W Pass-Through · SD UHS-II', 'Pulse 7-in-1 USB-C Hub Mini (4K60 HDMI · 100W Pass-Through · SD UHS-II) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 3999, NULL, '8504', 18, 56, false, false, '["https://images.unsplash.com/photo-1724251280779-65a10faf1b6a?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Alabaster","hex":"#EFECE6","sku_suffix":"ALB","image":"https://images.unsplash.com/photo-1724251280779-65a10faf1b6a?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-606"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'nomad-universal-gan-adapter-37', 'KV-TCH-607', 'Nomad Universal GaN Adapter', '150+ Country Slide-Lock with 3× USB-C', 'Nomad Universal GaN Adapter (150+ Country Slide-Lock with 3× USB-C) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 4299, 4944, '8504', 18, 21, false, false, '["https://images.unsplash.com/photo-1641482798760-3a299d5337a5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1641482798760-3a299d5337a5?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-607"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'apex-3-in-1-foldable-pad-38', 'KV-TCH-608', 'Apex Wireless MagSafe Charging Stand', '15W Weighted Pedestal · StandBy Nightstand & Desk Dock', 'Solid CNC charging stand tilting smartphones at a 45° desk angle for glanceable calendar and timer focus while delivering steady wireless power.', 'tech', 5999, NULL, '8504', 18, 31, false, false, '["https://images.unsplash.com/photo-1702561474118-1293a84525d7?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1702561474118-1293a84525d7?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-608"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'vector-right-angle-usb4-cable-39', 'KV-TCH-609', 'Vector Right-Angle USB4 Cable', '40Gbps 8K60 Display + 240W Short Link (0.5m)', 'Vector Right-Angle USB4 Cable (40Gbps 8K60 Display + 240W Short Link (0.5m)) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 1899, NULL, '8504', 18, 41, false, false, '["https://images.unsplash.com/photo-1647180932498-1f145c17e3be?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Space Charcoal","hex":"#1F1F1F","sku_suffix":"CHR","image":"https://images.unsplash.com/photo-1647180932498-1f145c17e3be?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-609"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'grid-6-outlet-surge-strip-40', 'KV-TCH-610', 'Grid Braided GaN Power Cord & Adapter', 'Reinforced Travel Lead · Anodized Stress-Relief Boots', 'High-flexibility power adapter paired with a shielded studio extension cord for clean single-cable routing from floor outlets.', 'tech', 4599, 5289, '8504', 18, 5, false, false, '["https://images.unsplash.com/photo-1747104528155-4635a2ed1500?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Raw Silver","hex":"#C8C8C2","sku_suffix":"SLV","image":"https://images.unsplash.com/photo-1747104528155-4635a2ed1500?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-610"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'aperture-cnc-webcam-cover-41', 'KV-TCH-611', 'Aperture 4K Studio Webcam', 'Sony STARVIS Sensor · Machined Aluminum Privacy Housing', 'Delivers crystal-clear 4K30 low-light color accuracy through an all-glass multi-element lens housed in a bead-blasted aluminum barrel with integrated magnetic cap.', 'tech', 899, NULL, '8504', 18, 16, false, false, '["https://images.unsplash.com/photo-1629429407756-446d66f5b24e?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Brushed Slate","hex":"#8F8E89","sku_suffix":"SLT","image":"https://images.unsplash.com/photo-1629429407756-446d66f5b24e?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-611"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'core-20-000mah-pd-power-bank-42', 'KV-TCH-612', 'Core 20,000mAh PD Battery Pack', '100W Bi-Directional USB-C · Airline-Approved Aluminum Case', 'High-density mobile workstation battery capable of replenishing a 16-inch laptop or powering field audio rigs through dual PD 3.0 ports.', 'tech', 6999, NULL, '8504', 18, 26, false, false, '["https://images.unsplash.com/photo-1594843665794-446ce915d840?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1594843665794-446ce915d840?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-612"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'studio-magsafe-car-mount-43', 'KV-TCH-613', 'Studio MagSafe Car Mount', 'CNC Aluminum Vent & Dash Magnetic Lock', 'Studio MagSafe Car Mount (CNC Aluminum Vent & Dash Magnetic Lock) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 2499, 2874, '8504', 18, 36, false, false, '["https://images.unsplash.com/photo-1695543862212-b36790a5cab7?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Oak","hex":"#4A3B32","sku_suffix":"OAK","image":"https://images.unsplash.com/photo-1695543862212-b36790a5cab7?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-613"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'link-2-5gbe-usb-c-ethernet-44', 'KV-TCH-614', 'Link 2.5GbE USB-C Ethernet', 'Passive Cooled Aluminum Network Adapter', 'Link 2.5GbE USB-C Ethernet (Passive Cooled Aluminum Network Adapter) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 2199, NULL, '8504', 18, 46, false, false, '["https://images.unsplash.com/photo-1641484166572-aa81223e813f?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2F2F2D","sku_suffix":"GRP","image":"https://images.unsplash.com/photo-1641484166572-aa81223e813f?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-614"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'clarity-oled-usb-power-meter-45', 'KV-TCH-615', 'Clarity Portable SSD 2TB', 'USB 3.2 Gen 2x2 (2000MB/s) · Ribbed Heatsink Shell', 'Pocket-sized sustained-speed NVMe solid-state drive built inside a CNC ribbed aluminum body that dissipates heat silently during 4K/8K ProRes transfers.', 'tech', 1999, NULL, '8504', 18, 56, false, false, '["https://images.unsplash.com/photo-1550041340-d07d32aa5f97?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Titanium","hex":"#9A9B9E","sku_suffix":"TIT","image":"https://images.unsplash.com/photo-1550041340-d07d32aa5f97?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-615"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'braid-displayport-1-4-cable-46', 'KV-TCH-616', 'Braid DisplayPort 1.4 Cable', '8K60 / 4K144Hz Shielded Studio Lead (2m)', 'Braid DisplayPort 1.4 Cable (8K60 / 4K144Hz Shielded Studio Lead (2m)) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 1699, 1954, '8504', 18, 21, false, false, '["https://images.unsplash.com/photo-1659462108623-c59d8d27f535?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1659462108623-c59d8d27f535?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-616"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'pod-magsafe-desk-puck-47', 'KV-TCH-617', 'Pod MagSafe Desk Puck', 'Weighted Silicone & Steel Wireless Pad', 'Pod MagSafe Desk Puck (Weighted Silicone & Steel Wireless Pad) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 2799, NULL, '8504', 18, 31, false, false, '["https://images.unsplash.com/photo-1702561474109-17616a842a5d?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1702561474109-17616a842a5d?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-617"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'deck-aluminum-tablet-stand-48', 'KV-TCH-618', 'Link Matte Wireless Studio Mouse', '8KHz Optical Tracking · PTFE Skates & Aluminum Wheel', 'Zero-latency wireless mouse shaped for relaxed palm and claw grip, pairing a solid CNC scroll wheel with rechargeable 70-day USB-C battery life.', 'tech', 4199, NULL, '8504', 18, 41, false, false, '["https://images.unsplash.com/photo-1514254651968-1c86261335e9?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Moss Matte","hex":"#465D4E","sku_suffix":"MOS","image":"https://images.unsplash.com/photo-1514254651968-1c86261335e9?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-618"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'micro-reader-sd-cfexpress-49', 'KV-TCH-619', 'Micro-Reader SD + CFexpress', 'UHS-II Dual-Slot High-Speed Offload Dock', 'Micro-Reader SD + CFexpress (UHS-II Dual-Slot High-Speed Offload Dock) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'tech', 3799, 4369, '8504', 18, 5, false, false, '["https://images.unsplash.com/photo-1672239069006-068c2ffcec87?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1672239069006-068c2ffcec87?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-619"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'anchor-magnetic-cable-clips-3x-50', 'KV-TCH-620', 'Anchor Coiled Keyboard & USB-C Cable', 'Double-Sleeved Techflex · CNC Aviator Push-Pull Collar', 'Hand-coiled matte paracord USB-C desk cable maintaining crisp coil tension between mechanical keyboards, audio interfaces, and docking hubs.', 'tech', 1199, NULL, '8504', 18, 16, false, false, '["https://images.unsplash.com/photo-1584670592170-e081aa4da903?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Brushed Slate","hex":"#8F8E89","sku_suffix":"SLT","image":"https://images.unsplash.com/photo-1584670592170-e081aa4da903?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · TECH"},{"label":"SKU Base","value":"KV-TCH-620"},{"label":"HSN / Tax","value":"HSN 8504 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'commuter-18l-everyday-pack-51', 'KV-CRY-601', 'Commuter 18L Everyday Pack', 'Suspended 16" Laptop Bay & Clamshell Open', 'Commuter 18L Everyday Pack (Suspended 16" Laptop Bay & Clamshell Open) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 12999, 14949, '4202', 18, 5, true, true, '["https://images.unsplash.com/photo-1491637639811-60e2756cc1c7?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1491637639811-60e2756cc1c7?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-601"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'tech-dopp-cable-folio-52', 'KV-CRY-602', 'Tech Dopp & Cable Folio', 'Accordion Ripstop Pockets with Elastic Loops', 'Tech Dopp & Cable Folio (Accordion Ripstop Pockets with Elastic Loops) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2999, NULL, '4202', 18, 21, true, false, '["https://images.unsplash.com/photo-1708447135262-850979354fcf?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1708447135262-850979354fcf?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-602"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'cipher-rfid-aluminum-wallet-53', 'KV-CRY-603', 'Cipher RFID Aluminum Wallet', 'CNC Machined 8-Card Ejector + Cash Strap', 'Cipher RFID Aluminum Wallet (CNC Machined 8-Card Ejector + Cash Strap) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2799, NULL, '4202', 18, 31, false, false, '["https://images.unsplash.com/photo-1639789972200-4c5dafacb6fd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1639789972200-4c5dafacb6fd?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-603"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'transit-crossbody-pouch-2-5l-54', 'KV-CRY-604', 'Transit Crossbody Pouch 2.5L', 'Ultra-Light X-Pac VX21 Pocket Relocator', 'Transit Crossbody Pouch 2.5L (Ultra-Light X-Pac VX21 Pocket Relocator) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3899, 4484, '4202', 18, 41, false, false, '["https://images.unsplash.com/photo-1543163836-2e529843d1e4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Ceramic White","hex":"#F3F1EC","sku_suffix":"WHT","image":"https://images.unsplash.com/photo-1543163836-2e529843d1e4?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-604"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'nomad-magnetic-folio-16-55', 'KV-CRY-605', 'Nomad Magnetic Folio 16"', 'Waxed Organic Canvas & Microsuede Sleeve', 'Nomad Magnetic Folio 16" (Waxed Organic Canvas & Microsuede Sleeve) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3499, NULL, '4202', 18, 51, false, false, '["https://images.unsplash.com/photo-1607582278079-ac14e6fb064c?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Alabaster","hex":"#EFECE6","sku_suffix":"ALB","image":"https://images.unsplash.com/photo-1607582278079-ac14e6fb064c?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-605"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'atelier-passport-boarding-case-56', 'KV-CRY-606', 'Atelier Passport & Boarding Case', 'Vegetable-Tanned Leather & Micro-Pen Slot', 'Atelier Passport & Boarding Case (Vegetable-Tanned Leather & Micro-Pen Slot) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3199, NULL, '4202', 18, 16, false, false, '["https://images.unsplash.com/photo-1579014134953-1580d7f123f3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Oak","hex":"#4A3B32","sku_suffix":"OAK","image":"https://images.unsplash.com/photo-1579014134953-1580d7f123f3?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-606"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'pivot-titanium-key-organizer-57', 'KV-CRY-607', 'Pivot Titanium Key Organizer', 'Silent Grade-5 Stack for 2–8 Keys', 'Pivot Titanium Key Organizer (Silent Grade-5 Stack for 2–8 Keys) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2299, 2644, '4202', 18, 26, false, false, '["https://images.unsplash.com/photo-1627685965893-a2420e23d1e4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Forest Olive","hex":"#3B5243","sku_suffix":"OLV","image":"https://images.unsplash.com/photo-1627685965893-a2420e23d1e4?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-607"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'studio-modular-tote-14l-58', 'KV-CRY-608', 'Studio Modular Tote 14L', 'Stand-Up Ballistic Base with Padded Tech Sleeve', 'Studio Modular Tote 14L (Stand-Up Ballistic Base with Padded Tech Sleeve) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 6999, NULL, '4202', 18, 36, false, false, '["https://images.unsplash.com/photo-1657603546559-c91ebd806127?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Space Charcoal","hex":"#1F1F1F","sku_suffix":"CHR","image":"https://images.unsplash.com/photo-1657603546559-c91ebd806127?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-608"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'compression-packing-cubes-3x-59', 'KV-CRY-609', 'Compression Packing Cubes (3x)', 'Ultralight 70D Ripstop Nylon Travel Set', 'Compression Packing Cubes (3x) (Ultralight 70D Ripstop Nylon Travel Set) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2699, NULL, '4202', 18, 46, false, false, '["https://images.unsplash.com/photo-1732963947955-858ad7d5e540?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1732963947955-858ad7d5e540?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-609"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'wash-minimalist-dopp-kit-60', 'KV-CRY-610', 'Wash Minimalist Dopp Kit', 'Waterproof TPU Liner & Wide Lay-Flat Zip', 'Wash Minimalist Dopp Kit (Waterproof TPU Liner & Wide Lay-Flat Zip) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3299, 3794, '4202', 18, 5, false, false, '["https://images.unsplash.com/photo-1506094543314-3747d5123bbe?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Ceramic White","hex":"#F3F1EC","sku_suffix":"WHT","image":"https://images.unsplash.com/photo-1506094543314-3747d5123bbe?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-610"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'field-tool-roll-organizer-61', 'KV-CRY-611', 'Field Tool & Roll Organizer', 'Waxed Canvas 6-Slot Everyday Utility Roll', 'Field Tool & Roll Organizer (Waxed Canvas 6-Slot Everyday Utility Roll) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2499, NULL, '4202', 18, 21, false, false, '["https://images.unsplash.com/photo-1549206652-ad0355aadd11?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1549206652-ad0355aadd11?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-611"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'weekender-32l-cabin-duffel-62', 'KV-CRY-612', 'Weekender 32L Cabin Duffel', 'Overhead-Compliant Carry-On with Shoe Bay', 'Weekender 32L Cabin Duffel (Overhead-Compliant Carry-On with Shoe Bay) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 14999, NULL, '4202', 18, 31, false, false, '["https://images.unsplash.com/photo-1794843620160-3114d82796cd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Deep Sage","hex":"#2D4A3E","sku_suffix":"SGE","image":"https://images.unsplash.com/photo-1794843620160-3114d82796cd?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-612"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'carabiner-grade-5-titanium-clip-63', 'KV-CRY-613', 'Carabiner Grade-5 Titanium Clip', 'Wire-Gate CNC Everyday Key Anchor', 'Carabiner Grade-5 Titanium Clip (Wire-Gate CNC Everyday Key Anchor) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 1499, 1724, '4202', 18, 41, false, false, '["https://images.unsplash.com/photo-1689844833510-10939e60e8dc?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2F2F2D","sku_suffix":"GRP","image":"https://images.unsplash.com/photo-1689844833510-10939e60e8dc?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-613"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'beacon-airtag-armor-case-64', 'KV-CRY-614', 'Beacon Leather EDC Pocket Tray', 'Vegetable-Tanned Full-Grain Leather · Snap Corners', 'Structured saddle-leather valet tray that snaps upright for pocket essentials at your desk and packs completely flat inside weekend carry luggage.', 'carry', 1299, NULL, '4202', 18, 51, false, false, '["https://images.unsplash.com/photo-1676276549687-6f51f6e406b0?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Titanium","hex":"#9A9B9E","sku_suffix":"TIT","image":"https://images.unsplash.com/photo-1676276549687-6f51f6e406b0?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-614"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'canopy-compact-storm-umbrella-65', 'KV-CRY-615', 'Canopy Structured Studio Tote 16L', 'Heavy Waxed Canvas · Padded 16" Tech Divider', 'Stand-up weather-resistant architectural tote with riveted harness handles and quick-grab magnetic pockets for notebooks and umbrellas.', 'carry', 2899, NULL, '4202', 18, 16, false, false, '["https://images.unsplash.com/photo-1617713211981-4e64ca81bdad?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1617713211981-4e64ca81bdad?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-615"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'utility-crossbody-strap-66', 'KV-CRY-616', 'Utility Crossbody Strap', 'Quick-Adjust Nylon Webbing + Fidlock Snap', 'Utility Crossbody Strap (Quick-Adjust Nylon Webbing + Fidlock Snap) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 1999, 2299, '4202', 18, 26, false, false, '["https://images.unsplash.com/photo-1764873958434-d7e900d05a65?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1764873958434-d7e900d05a65?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-616"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'lens-camera-cube-insert-67', 'KV-CRY-617', 'Lens & Camera Cube Insert', 'Padded Divider Pod for Mirror-Less Kits', 'Lens & Camera Cube Insert (Padded Divider Pod for Mirror-Less Kits) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 3599, NULL, '4202', 18, 36, false, false, '["https://images.unsplash.com/photo-1763634708808-c56bf88021fd?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Moss Matte","hex":"#465D4E","sku_suffix":"MOS","image":"https://images.unsplash.com/photo-1763634708808-c56bf88021fd?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-617"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'hydro-vessel-950ml-matte-68', 'KV-CRY-618', 'Hydro Vessel 950ml Matte', 'Double-Wall Vacuum Insulated Field Bottle', 'Hydro Vessel 950ml Matte (Double-Wall Vacuum Insulated Field Bottle) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 2599, NULL, '4202', 18, 46, false, false, '["https://images.unsplash.com/photo-1762681206108-ce20fc3cf7c2?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1762681206108-ce20fc3cf7c2?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-618"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'courier-messenger-brief-12l-69', 'KV-CRY-619', 'Courier Messenger Brief 12L', 'Convertible Briefcase & Shoulder Carry', 'Courier Messenger Brief 12L (Convertible Briefcase & Shoulder Carry) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 9999, 11499, '4202', 18, 5, false, false, '["https://images.unsplash.com/photo-1732963878674-651e7f5f71d7?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Ceramic White","hex":"#F3F1EC","sku_suffix":"WHT","image":"https://images.unsplash.com/photo-1732963878674-651e7f5f71d7?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-619"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'slim-card-sleeve-vegetable-tan-70', 'KV-CRY-620', 'Slim Card Sleeve Vegetable Tan', '3-Slot Hand-Burnished Edge Pocket Wallet', 'Slim Card Sleeve Vegetable Tan (3-Slot Hand-Burnished Edge Pocket Wallet) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'carry', 1899, NULL, '4202', 18, 21, false, false, '["https://images.unsplash.com/photo-1518118014377-ce94f3eae7af?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Alabaster","hex":"#EFECE6","sku_suffix":"ALB","image":"https://images.unsplash.com/photo-1518118014377-ce94f3eae7af?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · CARRY"},{"label":"SKU Base","value":"KV-CRY-620"},{"label":"HSN / Tax","value":"HSN 4202 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'monolith-nearfield-monitors-pair-71', 'KV-AUD-601', 'Monolith Nearfield Monitors (Pair)', '4" Kevlar Woofer · Class-D Bi-Amped', 'Monolith Nearfield Monitors (Pair) (4" Kevlar Woofer · Class-D Bi-Amped) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 24999, 28749, '8518', 18, 5, true, true, '["https://images.unsplash.com/photo-1507878566509-a0dbe19677a5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Titanium","hex":"#9A9B9E","sku_suffix":"TIT","image":"https://images.unsplash.com/photo-1507878566509-a0dbe19677a5?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-601"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'air-true-wireless-reference-buds-72', 'KV-AUD-602', 'Air True Wireless Reference Buds', 'Hybrid ANC · Multipoint · Qi2 Case', 'Air True Wireless Reference Buds (Hybrid ANC · Multipoint · Qi2 Case) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 11999, NULL, '8518', 18, 26, true, false, '["https://images.unsplash.com/photo-1579674862001-405e6b05fe0b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1579674862001-405e6b05fe0b?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-602"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'dac-01-desktop-usb-c-amp-73', 'KV-AUD-603', 'Dac-01 Desktop USB-C Amp', 'ESS Sabre 32-Bit DAC with Knurled Gain Dial', 'Dac-01 Desktop USB-C Amp (ESS Sabre 32-Bit DAC with Knurled Gain Dial) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 8499, NULL, '8518', 18, 36, false, false, '["https://images.unsplash.com/photo-1736289150235-7dc9b851511a?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1736289150235-7dc9b851511a?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-603"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'planar-studio-iem-monitors-74', 'KV-AUD-604', 'Planar Studio IEM Monitors', '14.2mm Planar Magnetic · Detachable MMCX', 'Planar Studio IEM Monitors (14.2mm Planar Magnetic · Detachable MMCX) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 9999, 11499, '8518', 18, 46, false, false, '["https://images.unsplash.com/photo-1564632516463-fd17f0bfdbff?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Titanium","hex":"#9A9B9E","sku_suffix":"TIT","image":"https://images.unsplash.com/photo-1564632516463-fd17f0bfdbff?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-604"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'broadcast-cardioid-usb-mic-75', 'KV-AUD-605', 'Broadcast Cardioid USB Mic', 'Zero-Latency Monitoring & Built-In Pop Filter', 'Broadcast Cardioid USB Mic (Zero-Latency Monitoring & Built-In Pop Filter) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 7999, NULL, '8518', 18, 56, false, false, '["https://images.unsplash.com/photo-1783980632895-808d298dd1df?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1783980632895-808d298dd1df?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-605"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'low-profile-desk-mic-boom-arm-76', 'KV-AUD-606', 'Low-Profile Desk Mic Boom Arm', 'Hidden Internal Cable Routing & Clamp', 'Low-Profile Desk Mic Boom Arm (Hidden Internal Cable Routing & Clamp) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 4999, NULL, '8518', 18, 21, false, false, '["https://images.unsplash.com/photo-1511314809310-f302437bc397?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Brushed Slate","hex":"#8F8E89","sku_suffix":"SLT","image":"https://images.unsplash.com/photo-1511314809310-f302437bc397?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-606"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'pulse-portable-bluetooth-cube-77', 'KV-AUD-607', 'Pulse Portable Bluetooth Cube', 'Anodized Grille · 18h Playtime · IP67', 'Pulse Portable Bluetooth Cube (Anodized Grille · 18h Playtime · IP67) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 6499, 7474, '8518', 18, 31, false, false, '["https://images.unsplash.com/photo-1699567364063-6e3a3768b564?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Alabaster","hex":"#EFECE6","sku_suffix":"ALB","image":"https://images.unsplash.com/photo-1699567364063-6e3a3768b564?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-607"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'isolation-speaker-wedge-pads-78', 'KV-AUD-608', 'Isolation Studio Bookshelf Speakers', 'Class-D Active Monitors · Acoustic Walnut Enclosure', 'Compact nearfield monitor pair combining silk-dome waveguides and vibration-damped isolation pads for accurate midrange studio monitoring.', 'audio', 1699, NULL, '8518', 18, 41, false, false, '["https://images.unsplash.com/photo-1790461765076-3554e41c4244?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Oak","hex":"#4A3B32","sku_suffix":"OAK","image":"https://images.unsplash.com/photo-1790461765076-3554e41c4244?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-608"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'balanced-4-4mm-braided-lead-79', 'KV-AUD-609', 'Balanced Acoustic Studio Monitors', 'Active Reference Pair · Machined Trim & Waveguide', 'Dual-amplified studio speakers tuned for flat frequency transparency and crisp vocal articulation across editing desks.', 'audio', 2999, NULL, '8518', 18, 51, false, false, '["https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-609"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'pocket-usb-c-hi-res-dongle-80', 'KV-AUD-610', 'Pocket USB-C DAC Amplifier', '32-bit/384kHz Sabre Chipset · Anodized Aluminum Shell', 'Pocket-sized lossless inline DAC & headphone amplifier driving high-impedance planar headphones directly from USB-C ports.', 'audio', 1799, 2069, '8518', 18, 5, false, false, '["https://images.unsplash.com/photo-1518972559570-7cc1309f3229?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Space Charcoal","hex":"#1F1F1F","sku_suffix":"CHR","image":"https://images.unsplash.com/photo-1518972559570-7cc1309f3229?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-610"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'acoustic-hexagon-wall-tiles-6x-81', 'KV-AUD-611', 'Acoustic Compact Smart Desk Speaker', '360° Waveguide Mesh · AirPlay 2 & Lossless Line-In', 'Omnidirectional woven-mesh studio speaker calibrated with room-sensing DSP for crisp vocal clarity at low late-night desk listening volumes.', 'audio', 3499, NULL, '8518', 18, 26, false, false, '["https://images.unsplash.com/photo-1544765293-9bc7486a8dfa?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Raw Silver","hex":"#C8C8C2","sku_suffix":"SLV","image":"https://images.unsplash.com/photo-1544765293-9bc7486a8dfa?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-611"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'vault-hard-shell-audio-case-82', 'KV-AUD-612', 'Vault Studio Condenser Microphone', 'Large-Diaphragm Cardioid · Brushed Black Chassis', 'Low-self-noise cardioid studio condenser capturing crisp acoustic warmth for voiceovers, instruments, and video calls.', 'audio', 1999, NULL, '8518', 18, 36, false, false, '["https://images.unsplash.com/photo-1530270392869-7e99d345638f?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Ceramic White","hex":"#F3F1EC","sku_suffix":"WHT","image":"https://images.unsplash.com/photo-1530270392869-7e99d345638f?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-612"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'knurled-desktop-volume-hub-83', 'KV-AUD-613', 'Knurled Desktop Volume Hub', 'USB-HID Lossless Hardware Rotary Controller', 'Knurled Desktop Volume Hub (USB-HID Lossless Hardware Rotary Controller) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 2799, 3219, '8518', 18, 46, false, false, '["https://images.unsplash.com/photo-1633455583806-a3b05280e293?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1633455583806-a3b05280e293?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-613"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'studio-open-back-mixing-cans-84', 'KV-AUD-614', 'Acoustic Vinyl Turntable & Preamp', 'Die-Cast Aluminum Platter · Carbon Tonearm & Phono Stage', 'Precision belt-drive studio turntable featuring a low-resonance matte plinth, carbon fiber tonearm, and switchable audiophile phono preamp.', 'audio', 16999, NULL, '8518', 18, 56, false, false, '["https://images.unsplash.com/photo-1618609377864-68609b857e90?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Deep Sage","hex":"#2D4A3E","sku_suffix":"SGE","image":"https://images.unsplash.com/photo-1618609377864-68609b857e90?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-614"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'tactile-ear-tip-memory-pack-85', 'KV-AUD-615', 'Tactile Open-Back Studio Headphones', '50mm Planar Drivers · Velvet Memory Cushions', 'Featherweight open-back reference headphones tuned for critical acoustic mixing and zero ear fatigue across long studio sessions.', 'audio', 999, NULL, '8518', 18, 21, false, false, '["https://images.unsplash.com/photo-1615375834706-98afda0d534f?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2F2F2D","sku_suffix":"GRP","image":"https://images.unsplash.com/photo-1615375834706-98afda0d534f?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-615"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'xlr-studio-interface-2-2-86', 'KV-AUD-616', 'XLR Studio Interface 2×2', 'Ultra-Low-Noise Preamps & 48V Phantom', 'XLR Studio Interface 2×2 (Ultra-Low-Noise Preamps & 48V Phantom) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 12499, 14374, '8518', 18, 31, false, false, '["https://images.unsplash.com/photo-1776794616047-e5c6b797def3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Titanium","hex":"#9A9B9E","sku_suffix":"TIT","image":"https://images.unsplash.com/photo-1776794616047-e5c6b797def3?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-616"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'braided-aux-3-5mm-studio-lead-87', 'KV-AUD-617', 'Braided Aux 3.5mm Studio Lead', 'Gold-Plated TRS Connectors (1.5m)', 'Braided Aux 3.5mm Studio Lead (Gold-Plated TRS Connectors (1.5m)) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'audio', 1199, NULL, '8518', 18, 41, false, false, '["https://images.unsplash.com/photo-1777216794536-7a32ce183d67?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1777216794536-7a32ce183d67?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-617"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'condenser-shock-mount-spider-88', 'KV-AUD-618', 'Tube Class-A Headphone Preamp', 'Machined Gain Dial · Balanced 4.4mm & 6.35mm Output', 'Compact desktop discrete Class-A amplifier delivering holographic staging and dead-silent noise floor across planar and dynamic studio cans.', 'audio', 2199, NULL, '8518', 18, 51, false, false, '["https://images.unsplash.com/photo-1621940760699-8fe82b462dfa?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1621940760699-8fe82b462dfa?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-618"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'optical-toslink-reference-cable-89', 'KV-AUD-619', 'Hi-Fi Reference Turntable Phono Stage', 'MM/MC Aluminum Chassis · Gold-Plated Balanced Outputs', 'Ultra-low-noise solid-state phono preamplifier housed in brushed anodized aluminum for linking turntables directly to studio monitors.', 'audio', 1399, 1609, '8518', 18, 5, false, false, '["https://images.unsplash.com/photo-1617618910255-0ff333c8b5d4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1617618910255-0ff333c8b5d4?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-619"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'acoustic-timber-diffuser-panel-90', 'KV-AUD-620', 'Studio Wireless Portable Bar Speaker', 'Anodized Extruded Grille · 24h Battery & Stereo Pair', 'Machined aluminum Bluetooth & USB-C DAC desk speaker offering tight low-end extension without overpowering minimalist workspaces.', 'audio', 5999, NULL, '8518', 18, 26, false, false, '["https://images.unsplash.com/photo-1511389290465-d11bafd4c1df?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1511389290465-d11bafd4c1df?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · AUDIO"},{"label":"SKU Base","value":"KV-AUD-620"},{"label":"HSN / Tax","value":"HSN 8518 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'beam-asymmetric-monitor-bar-91', 'KV-LGT-601', 'Beam Asymmetric Monitor Bar', 'Zero-Glare Screen Light + Wireless Puck Dial', 'Beam Asymmetric Monitor Bar (Zero-Glare Screen Light + Wireless Puck Dial) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 5499, 6324, '9405', 18, 5, true, true, '["https://images.unsplash.com/photo-1783149133585-6082c2ef01f6?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Titanium","hex":"#9A9B9E","sku_suffix":"TIT","image":"https://images.unsplash.com/photo-1783149133585-6082c2ef01f6?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-601"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'cylinder-cordless-table-lamp-92', 'KV-LGT-602', 'Cylinder Cordless Table Lamp', 'Touch Dimming · 40h USB-C Rechargeable Cell', 'Cylinder Cordless Table Lamp (Touch Dimming · 40h USB-C Rechargeable Cell) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 4299, NULL, '9405', 18, 31, true, false, '["https://images.unsplash.com/photo-1580130281320-0ef0754f2bf7?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1580130281320-0ef0754f2bf7?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-602"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'arc-architectural-floor-lamp-93', 'KV-LGT-603', 'Arc Architectural Floor Lamp', '165cm Minimalist Column with Warm-Dim LED', 'Arc Architectural Floor Lamp (165cm Minimalist Column with Warm-Dim LED) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 17999, NULL, '9405', 18, 41, false, false, '["https://images.unsplash.com/photo-1763616828225-95befdfddc0c?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1763616828225-95befdfddc0c?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-603"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'beacon-brass-bedside-lantern-94', 'KV-LGT-604', 'Beacon Brass Bedside Lantern', '2200K–3000K Candle-Warm Portable Glow', 'Beacon Brass Bedside Lantern (2200K–3000K Candle-Warm Portable Glow) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 6299, 7244, '9405', 18, 51, false, false, '["https://images.unsplash.com/photo-1692729396331-46220a431d39?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Moss Matte","hex":"#465D4E","sku_suffix":"MOS","image":"https://images.unsplash.com/photo-1692729396331-46220a431d39?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-604"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'linear-magnetic-under-shelf-bar-95', 'KV-LGT-605', 'Linear Magnetic Under-Shelf Bar', 'Motion-Sensed CRI 95+ Aluminum Strip (60cm)', 'Linear Magnetic Under-Shelf Bar (Motion-Sensed CRI 95+ Aluminum Strip (60cm)) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 2699, NULL, '9405', 18, 16, false, false, '["https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-605"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'studio-clamp-drafting-lamp-96', 'KV-LGT-606', 'Studio Clamp Drafting Lamp', '3-Axis Counterbalanced Desk Clamp Optics', 'Studio Clamp Drafting Lamp (3-Axis Counterbalanced Desk Clamp Optics) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 7999, NULL, '9405', 18, 26, false, false, '["https://images.unsplash.com/photo-1731865383019-e63e0f1461c4?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Brushed Slate","hex":"#8F8E89","sku_suffix":"SLT","image":"https://images.unsplash.com/photo-1731865383019-e63e0f1461c4?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-606"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'orb-opal-frosted-glass-sphere-97', 'KV-LGT-607', 'Orb Opal Frosted Glass Sphere', 'Hand-Blown Matte Diffuser on Stone Base', 'Orb Opal Frosted Glass Sphere (Hand-Blown Matte Diffuser on Stone Base) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 5299, 6094, '9405', 18, 36, false, false, '["https://images.unsplash.com/photo-1667312939978-64cf31718a6e?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Alabaster","hex":"#EFECE6","sku_suffix":"ALB","image":"https://images.unsplash.com/photo-1667312939978-64cf31718a6e?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-607"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'sconce-minimalist-wall-washer-98', 'KV-LGT-608', 'Sconce Minimalist Wall Washer', 'Up/Down Indirect Architectural Aluminum Fixture', 'Sconce Minimalist Wall Washer (Up/Down Indirect Architectural Aluminum Fixture) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 6999, NULL, '9405', 18, 46, false, false, '["https://images.unsplash.com/photo-1790605762222-62b40faaa6da?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Oak","hex":"#4A3B32","sku_suffix":"OAK","image":"https://images.unsplash.com/photo-1790605762222-62b40faaa6da?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-608"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'folio-clip-on-book-light-99', 'KV-LGT-609', 'Folio Clip-On Book Light', 'Amber Blue-Light-Free 1800K Night Reader', 'Folio Clip-On Book Light (Amber Blue-Light-Free 1800K Night Reader) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 1599, NULL, '9405', 18, 56, false, false, '["https://images.unsplash.com/photo-1609847214283-8bad801da710?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Forest Olive","hex":"#3B5243","sku_suffix":"OLV","image":"https://images.unsplash.com/photo-1609847214283-8bad801da710?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-609"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'pendant-linear-studio-bar-100', 'KV-LGT-610', 'Pendant Linear Studio Bar', '120cm Suspended Aluminum Task Luminaire', 'Pendant Linear Studio Bar (120cm Suspended Aluminum Task Luminaire) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 14999, 17249, '9405', 18, 5, false, false, '["https://images.unsplash.com/photo-1538736534647-5f2c753ec48d?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Space Charcoal","hex":"#1F1F1F","sku_suffix":"CHR","image":"https://images.unsplash.com/photo-1538736534647-5f2c753ec48d?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-610"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'monolith-bedside-cube-glow-101', 'KV-LGT-611', 'Monolith Bedside Cube Glow', 'Smoked Walnut & Warm Acrylic Ambient Light', 'Monolith Bedside Cube Glow (Smoked Walnut & Warm Acrylic Ambient Light) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 3499, NULL, '9405', 18, 31, false, false, '["https://images.unsplash.com/photo-1687816043096-bb2e47b4d9be?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Raw Silver","hex":"#C8C8C2","sku_suffix":"SLV","image":"https://images.unsplash.com/photo-1687816043096-bb2e47b4d9be?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-611"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'spot-accent-desk-projector-102', 'KV-LGT-612', 'Spot Accent Desk Projector', 'Precision 24° Optical Glass Lens Task Light', 'Spot Accent Desk Projector (Precision 24° Optical Glass Lens Task Light) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 4799, NULL, '9405', 18, 41, false, false, '["https://images.unsplash.com/photo-1753932847231-7949af383b98?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Ceramic White","hex":"#F3F1EC","sku_suffix":"WHT","image":"https://images.unsplash.com/photo-1753932847231-7949af383b98?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-612"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'halo-ring-creator-key-light-103', 'KV-LGT-613', 'Halo Ring Creator Key Light', 'CRI 98+ Bi-Color Softbox with Desk Stand', 'Halo Ring Creator Key Light (CRI 98+ Bi-Color Softbox with Desk Stand) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 6499, 7474, '9405', 18, 51, false, false, '["https://images.unsplash.com/photo-1789654497706-b656d8e4116f?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1789654497706-b656d8e4116f?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-613"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'dusk-sunset-ambient-projector-104', 'KV-LGT-614', 'Dusk Stoneware Ambient Table Lamp', 'Matte Ceramic Base · Warm Linen Diffuser Shade (2700K)', 'Slip-cast ceramic base supporting a woven natural linen drum shade for soft, glare-free ambient glow across bedside tables and shelves.', 'lighting', 2999, NULL, '9405', 18, 16, false, false, '["https://images.unsplash.com/photo-1667857527335-cf4f8e927724?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Deep Sage","hex":"#2D4A3E","sku_suffix":"SGE","image":"https://images.unsplash.com/photo-1667857527335-cf4f8e927724?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-614"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'smart-cri-98-e27-filament-bulb-105', 'KV-LGT-615', 'Filamento Warm Edison Bulb Lamp', 'Smoked Amber Glass · Weighted Solid Brass Socket', 'Exposed 2200K spiral-filament accent lamp mounted in a heavy machined plinth with integrated stepless dimmer.', 'lighting', 1199, NULL, '9405', 18, 26, false, false, '["https://images.unsplash.com/photo-1774647003273-884b87f4ca62?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite","hex":"#2F2F2D","sku_suffix":"GRP","image":"https://images.unsplash.com/photo-1774647003273-884b87f4ca62?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-615"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'puck-under-cabinet-light-set-3x-106', 'KV-LGT-616', 'Puck Under-Cabinet Light Set (3x)', 'Magnetic USB-C Rechargeable Warm Strips', 'Puck Under-Cabinet Light Set (3x) (Magnetic USB-C Rechargeable Warm Strips) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 2399, 2759, '9405', 18, 36, false, false, '["https://images.unsplash.com/photo-1791387517223-869a726e7c30?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Titanium","hex":"#9A9B9E","sku_suffix":"TIT","image":"https://images.unsplash.com/photo-1791387517223-869a726e7c30?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-616"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'nomad-leather-handle-lantern-107', 'KV-LGT-617', 'Nomad Leather-Handle Lantern', 'IP54 Outdoor & Patio Cordless Ambient Light', 'Nomad Leather-Handle Lantern (IP54 Outdoor & Patio Cordless Ambient Light) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 4999, NULL, '9405', 18, 46, false, false, '["https://images.unsplash.com/photo-1590311823596-cc7698382492?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk Matte","hex":"#EDEAE4","sku_suffix":"CHK","image":"https://images.unsplash.com/photo-1590311823596-cc7698382492?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-617"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'ceramic-matte-dome-table-lamp-108', 'KV-LGT-618', 'Ceramic Matte Dome Table Lamp', 'Slip-Cast Stoneware Shade · Linen Cord', 'Ceramic Matte Dome Table Lamp (Slip-Cast Stoneware Shade · Linen Cord) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 7499, NULL, '9405', 18, 56, false, false, '["https://images.unsplash.com/photo-1780140765084-88e4e0d75528?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm Stone","hex":"#B8A895","sku_suffix":"STN","image":"https://images.unsplash.com/photo-1780140765084-88e4e0d75528?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-618"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'task-slim-aluminum-spotlight-109', 'KV-LGT-619', 'Task Slim Aluminum Spotlight', 'Magnetic Rail Mount Focused Reading Beam', 'Task Slim Aluminum Spotlight (Magnetic Rail Mount Focused Reading Beam) is engineered under KOVA''s functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.', 'lighting', 3899, 4484, '9405', 18, 5, false, false, '["https://images.unsplash.com/photo-1769255119650-f658d3dbc397?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Tan","hex":"#C6A987","sku_suffix":"TAN","image":"https://images.unsplash.com/photo-1769255119650-f658d3dbc397?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-619"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'rotary-brass-inline-dimmer-110', 'KV-LGT-620', 'Rotary Brass Bedside Accent Lamp', 'Unlacquered Solid Brass Stem · Dim-to-Warm Opal Diffuser', 'Heavy-weighted solid brass luminaire with smooth rotary dimming from crisp reading illumination down to an amber 2000K evening glow.', 'lighting', 1899, NULL, '9405', 18, 31, false, false, '["https://images.unsplash.com/photo-1576054595984-a4b05c80e70b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#141414","sku_suffix":"OBS","image":"https://images.unsplash.com/photo-1576054595984-a4b05c80e70b?auto=format&fit=crop&w=1000&q=80"}]'::jsonb, '[{"label":"Series","value":"Collection 04 · LIGHTING"},{"label":"SKU Base","value":"KV-LGT-620"},{"label":"HSN / Tax","value":"HSN 9405 (18% GST)"},{"label":"Warranty","value":"2-Year KOVA Studio Coverage"}]'::jsonb, 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-contour-oak-desk-console', 'KV-WRK-701', 'Contour Solid Oak Desk Console', 'Floating Dual-Bay Riser with Hidden Cable Raceway', 'CNC-milled from kiln-dried white oak over powder-coated 3mm steel legs. Elevates dual 27-inch monitors to eye level while concealing power strips, audio interfaces, and SSD arrays inside its brushed rear channel.', 'workspace', 12999, 14999, '9403', 18, 14, true, false, '["https://images.unsplash.com/photo-1758640920659-0bb864175983?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Natural Oak","hex":"#C6A984","sku_suffix":"OAK"},{"name":"Smoked Walnut","hex":"#4A3A2E","sku_suffix":"WLN"},{"name":"Matte Obsidian","hex":"#111111","sku_suffix":"OBS"}]'::jsonb, '[{"label":"Dimensions","value":"1120 × 240 × 112 mm"},{"label":"Load Capacity","value":"35 kg Distributed Static Load"},{"label":"Cable Channel","value":"Integrated Rear 42mm Raceway"},{"label":"Feet","value":"Non-Slip Cork Vibration Pads"}]'::jsonb, 'FSC White Oak, 3mm Powder-Coated Carbon Steel, Natural Cork'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-grid-aluminum-monitor-arm', 'KV-WRK-702', 'Grid Gas-Spring Monitor Arm', 'Zero-Drift Single Display Articulating Mount', 'Precision-balanced pneumatic monitor arm engineered for ultrawide studio displays up to 11 kg. Features tool-less tension tuning, concealed spine routing, and a low-profile desk clamp that leaves full surface area open.', 'workspace', 7499, 8999, '8302', 18, 22, false, true, '["https://images.unsplash.com/photo-1659958661414-59d7bd483853?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#111111","sku_suffix":"OBS"},{"name":"Raw Silver","hex":"#C8C8C2","sku_suffix":"SLV"}]'::jsonb, '[{"label":"Display Support","value":"17\"–38\" · VESA 75×75 / 100×100"},{"label":"Payload Range","value":"2.0 – 11.0 kg"},{"label":"Articulation","value":"±90° Swivel, +85°/-25° Tilt, 360° Pivot"},{"label":"Desk Clamp","value":"10 – 85 mm Surface Thickness"}]'::jsonb, 'Die-Cast 6061 Aluminum Alloy, Hardened Steel Spring Core'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-monolith-matte-reference-display-frame', 'KV-WRK-703', 'Studio Reference Desk Mat Pro XL', 'Micro-Woven Low-Friction Control Surface', 'Oversized 900 × 420 mm architectural desk pad calibrated for high-DPI optical sensors and quiet typing. Finished with sub-surface stitched edges and a dense natural rubber base that never curls or drifts.', 'workspace', 2499, 2999, '5903', 12, 38, false, false, '["https://images.unsplash.com/photo-1587522384446-64daf3e2689a?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Graphite Slate","hex":"#2D2E30","sku_suffix":"SLT"},{"name":"Warm Stone","hex":"#D8D4CC","sku_suffix":"STN"}]'::jsonb, '[{"label":"Dimensions","value":"900 × 420 × 4 mm"},{"label":"Weave","value":"Water-Repellent Tight Micro-Fiber"},{"label":"Base","value":"High-Density Anti-Slip Natural Rubber"},{"label":"Edge Profile","value":"Flush Sub-Surface Lock Stitch"}]'::jsonb, 'Technical Polyester Micro-Weave, Natural Rubber'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-plinth-ceramic-planter-tray', 'KV-WRK-704', 'Plinth Modular Desk Organizer Set', 'Weighted Concrete-Finish Pen, Note & Card System', 'A three-piece architectural tray system uniting a shallow catch-all dish, vertical index note slot, and bored pen cylinder. Cast in mineral composite with micro-beveled edges to anchor minimalist desk setups.', 'workspace', 3199, 3799, '6810', 12, 27, false, false, '["https://images.unsplash.com/photo-1774578341940-6b853bd43df5?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Raw Chalk","hex":"#E5E2DC","sku_suffix":"CHK"},{"name":"Charcoal Basalt","hex":"#323230","sku_suffix":"BSL"}]'::jsonb, '[{"label":"Components","value":"3 Modular Interlocking Pieces"},{"label":"Total Weight","value":"1.15 kg Solid Mineral Composite"},{"label":"Underside","value":"Recessed Merino Felt Liner"},{"label":"Finish","value":"Hand-Sealed Matte Stain Guard"}]'::jsonb, 'Mineral Acrylic Composite, 1.5mm Merino Felt'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-chrono-mag-edc-dock', 'KV-TCH-705', 'Chrono Mag 2-in-1 Bedside Dock', 'Machined Steel Phone & Watch Nightstand Stand', 'Heavyweight nightstand dock balancing magnetic phone charging in StandBy orientation alongside a discreet watch puck bay. Turned from solid brushed steel so one-handed lift-off never drags the base across wood.', 'tech', 6299, 7499, '8504', 18, 19, true, true, '["https://images.unsplash.com/photo-1504610926078-a1611febcad3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Jet Obsidian","hex":"#111111","sku_suffix":"OBS"},{"name":"Brushed Titanium","hex":"#9A9B9F","sku_suffix":"TIT"}]'::jsonb, '[{"label":"Wireless Output","value":"15W Qi2 Phone + 5W Watch Fast Charge"},{"label":"Input","value":"USB-C PD 30W (Braided Cable Included)"},{"label":"Base Mass","value":"680 g Weighted Stainless Steel"},{"label":"Safety","value":"FOD, Thermal & Surge Protection"}]'::jsonb, '304 Brushed Stainless Steel, N52 Neodymium Array, Silicone'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-nexus-thunderbolt-14-dock', 'KV-TCH-706', 'Nexus Thunderbolt 4 Studio Dock', '14-Port 96W Single-Cable Workstation Hub', 'Turns any laptop into a full production suite through a single Thunderbolt 4 tether. Drives dual 4K 60Hz monitors, 2.5GbE Ethernet, UHS-II SD cards, and 96W host charging inside an extruded passive-cooled chassis.', 'tech', 16999, 19999, '8471', 18, 11, true, false, '["https://images.unsplash.com/photo-1491933382434-500287f9b54b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Anodized Silver","hex":"#C8C8C2","sku_suffix":"SLV"},{"name":"Space Charcoal","hex":"#262626","sku_suffix":"CHR"}]'::jsonb, '[{"label":"Bandwidth","value":"40 Gbps Thunderbolt 4 Certified"},{"label":"Host Power","value":"Up to 96W PD Continuous Delivery"},{"label":"Video Output","value":"Dual 4K@60Hz or Single 8K@30Hz"},{"label":"Network & Card","value":"2.5GbE RJ45 + UHS-II SD/microSD"}]'::jsonb, 'Extruded 6063 Anodized Aluminum, Copper Thermal Fins'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-slate-1tb-nvme-enclosure', 'KV-TCH-707', 'Slate USB4 Portable NVMe Enclosure', 'IP65 Tool-Free Finned Solid-State Drive Case', 'Pocket-sized aluminum heatsink enclosure built for 4K ProRes scratch disks and rapid daily backups. Delivers sustained 3,800 MB/s read/write speeds with thermal pads transferring heat cleanly into machined ribs.', 'tech', 4999, 5999, '8471', 18, 30, false, false, '["https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Black","hex":"#111111","sku_suffix":"BLK"},{"name":"Forest Sage","hex":"#2D4A3E","sku_suffix":"SGE"}]'::jsonb, '[{"label":"Interface","value":"USB4 / TB3-4 (40 Gbps Max)"},{"label":"Compatibility","value":"M.2 NVMe 2280 / 2260 / 2242"},{"label":"Protection","value":"IP65 Dust & Splash Resistant Seal"},{"label":"Dimensions","value":"104 × 52 × 14 mm · 98 g"}]'::jsonb, 'CNC Ribbed Aluminum, Silicone Perimeter Gasket'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-pulse-65w-slim-travel-brick', 'KV-TCH-708', 'Pulse 65W Ultra-Slim GaN Adapter', 'Flat Pocket-Profile Dual USB-C Travel Charger', 'Only 14mm thin to slip flat into laptop sleeves and front sling pockets. Foldable pins, interchangeable EU/UK travel prongs, and dynamic GaN III power sharing keep ultrabooks and phones topped off globally.', 'tech', 3799, 4499, '8504', 18, 41, false, true, '["https://images.unsplash.com/photo-1677145503731-87bfe49e5c67?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Warm White","hex":"#EFECE6","sku_suffix":"WHT"},{"name":"Matte Obsidian","hex":"#111111","sku_suffix":"OBS"}]'::jsonb, '[{"label":"Output","value":"65W Single / 45W + 20W Dual USB-C"},{"label":"Profile","value":"14 mm Ultra-Flat · 118 g"},{"label":"Voltage","value":"100–240V ~ 50/60Hz Global Travel"},{"label":"Certification","value":"BIS, CE & RoHS Compliant"}]'::jsonb, 'Matte Flame-Retardant PC, Solid Brass Foldable Pins'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-nomad-24l-weatherproof-pack', 'KV-CRY-709', 'Nomad 24L Weatherproof Commuter Pack', 'Clamshell Carry-On Backpack with Suspended Laptop Vault', 'Designed around clean architectural lines with zero dangling straps. Opens 180° for modular packing, hides a brushed-fleece 16-inch laptop compartment, and shrugs off monsoon downpours with aqua-guard zippers.', 'carry', 8999, 10499, '4202', 18, 16, true, true, '["https://images.unsplash.com/photo-1577733975197-3b950ca5cabe?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Stone Grey","hex":"#7A7D80","sku_suffix":"GRY"},{"name":"Matte Obsidian","hex":"#111111","sku_suffix":"OBS"}]'::jsonb, '[{"label":"Volume","value":"24 L · 480 × 310 × 175 mm"},{"label":"Laptop Fit","value":"Up to 16\" MacBook Pro (Suspended)"},{"label":"Zippers","value":"YKK AquaGuard Weather-Sealed #8"},{"label":"Weight","value":"1.12 kg Empty"}]'::jsonb, '840D Recycled Ballistic Nylon, Vegetable-Tanned Leather Accents'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-flatlay-tech-organizer-folio', 'KV-CRY-710', 'Field Flat-Lay Tech Kit Pro', 'Accordion Cable, Charger & SSD Travel Organizer', 'Stands upright on café tables and folds flat inside any backpack. Elastic woven loops, magnetic slip pockets, and a padded divider secure power bricks, camera batteries, pens, and dongles without tangled knots.', 'carry', 2999, 3499, '4202', 18, 34, false, false, '["https://images.unsplash.com/photo-1528921581519-52b9d779df2b?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Black","hex":"#111111","sku_suffix":"BLK"},{"name":"Warm Sand","hex":"#C9BEA8","sku_suffix":"SND"}]'::jsonb, '[{"label":"Dimensions","value":"245 × 145 × 72 mm"},{"label":"Pockets","value":"9 Internal Compartments + Magnetic Pen Bay"},{"label":"Opening","value":"180° Accordion Gusset"},{"label":"Water Resistance","value":"DWR Coated Exterior Shell"}]'::jsonb, '600D Recycled Canvas, Ripstop Lining, YKK Zipper'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-ridge-20l-expedition-rucksack', 'KV-CRY-711', 'Ridge 20L Roll-Top Daypack', 'Expandable Urban & Weekend Trail Pack', 'Expands from 18L to 24L via a single anodized aluminum G-hook roll closure. A breathable molded back panel and quick side-zip main access keep transit essentials within effortless reach from studio to station.', 'carry', 7699, 8999, '4202', 18, 15, false, false, '["https://images.unsplash.com/photo-1622260614153-03223fb72052?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Forest Moss","hex":"#2D4A3E","sku_suffix":"MOS"},{"name":"Charcoal Earth","hex":"#3A3632","sku_suffix":"ETH"}]'::jsonb, '[{"label":"Capacity","value":"18 L – 24 L Expandable Roll-Top"},{"label":"Hardware","value":"CNC Aluminum G-Hook Closure"},{"label":"Side Access","value":"Full-Height Weatherproof Side Zip"},{"label":"Bottle Pockets","value":"Dual Stretch Gusset (Up to 1L)"}]'::jsonb, 'Waxed Cordura 500D Nylon, Bridle Leather Pull Tabs'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-atelier-leather-bucket-pack', 'KV-CRY-712', 'Atelier Hybrid Leather Commuter Tote', 'Full-Grain Vegetable-Tanned Pack & Brief', 'Structured everyday carry blending full-grain cognac saddle leather panels with matte ballistic canvas. Converts seamlessly between padded shoulder straps and briefcase carry handles for studio client meetings.', 'carry', 11499, 13499, '4202', 18, 9, true, false, '["https://images.unsplash.com/photo-1577733966973-d680bffd2e80?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Cognac / Black","hex":"#8A5A36","sku_suffix":"COG"},{"name":"All Obsidian","hex":"#111111","sku_suffix":"OBS"}]'::jsonb, '[{"label":"Capacity","value":"19 L Structured Silhouette"},{"label":"Laptop Sleeve","value":"Padded 15.6\" Suede-Lined Bay"},{"label":"Leather Grade","value":"1.8mm Vegetable-Tanned Full-Grain"},{"label":"Base","value":"Reinforced Water-Resistant Boot"}]'::jsonb, 'Full-Grain Saddle Leather, 1000D Ballistic Nylon, Micro-Suede'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-datum-hybrid-anc-headphones', 'KV-AUD-713', 'Datum Hybrid ANC Over-Ear', '48-Hour Adaptive Noise-Cancelling Reference Headphones', 'Tuned for zero-fatigue studio editing and long-haul flights. Custom 40mm biocellulose drivers deliver flat, articulated lows while six beamforming microphones continuously attenuate ambient cabin hum by up to 42 dB.', 'audio', 14999, 17999, '8518', 18, 18, true, true, '["https://images.unsplash.com/photo-1594215741864-6024bef4f3e3?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Slate","hex":"#4B4E53","sku_suffix":"SLT"},{"name":"Obsidian Black","hex":"#111111","sku_suffix":"OBS"}]'::jsonb, '[{"label":"Drivers","value":"40 mm Custom Biocellulose Dynamic"},{"label":"Battery Life","value":"48 hrs ANC On · 60 hrs Standard"},{"label":"Codecs","value":"LDAC, AAC, aptX Adaptive + USB-C Lossless"},{"label":"Weight","value":"248 g Memory-Foam Lambskin Pads"}]'::jsonb, 'Anodized Aluminum Yokes, Protein Leather, Memory Foam'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-echo-minimal-wireless-overear', 'KV-AUD-714', 'Echo Studio Wireless Headphones', 'Featherweight Multipoint Focus Headphones', 'Clean matte silhouette stripped of glossy branding and harsh LEDs. Seamless dual-device Bluetooth 5.4 switching lets you move effortlessly between workstation calls and mobile playlists.', 'audio', 9499, 11499, '8518', 18, 25, false, false, '["https://images.unsplash.com/photo-1574436782441-05ef8ab77077?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Charcoal","hex":"#1F1F1D","sku_suffix":"CHR"},{"name":"Warm Sand","hex":"#CFC7BA","sku_suffix":"SND"}]'::jsonb, '[{"label":"Connectivity","value":"Bluetooth 5.4 Multipoint + 3.5mm Aux"},{"label":"Playtime","value":"40 Hours · 10-Min Quick Charge = 5 hrs"},{"label":"Frequency","value":"20 Hz – 40 kHz Hi-Res Certified"},{"label":"Controls","value":"Tactile Anodized Volume Dial"}]'::jsonb, 'Reinforced Polymer Composite, Brushed Steel Slider, Vegan Leather'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-analog-wired-monitor-headphones', 'KV-AUD-715', 'Analog Reference Wired Monitors', 'Closed-Back Mixing & Mastering Headphones', 'Zero-latency analog monitoring engineered for audio engineers, podcasters, and critical vinyl listening. Built with replaceable ear cushions, coiled brass-plug cable, and a neutral studio frequency curve.', 'audio', 8499, 9999, '8518', 18, 20, false, false, '["https://images.unsplash.com/photo-1520005258079-0b2cfc298a22?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Studio Black","hex":"#111111","sku_suffix":"BLK"},{"name":"Brass Accent","hex":"#9E8149","sku_suffix":"BRS"}]'::jsonb, '[{"label":"Impedance","value":"32 Ω Low-Resistance Studio Load"},{"label":"Cable","value":"Detachable 1.5m Straight + 3m Coiled"},{"label":"Connector","value":"Gold-Plated 3.5mm w/ 6.35mm Adapter"},{"label":"Design","value":"Serviceable Modular Hinges & Pads"}]'::jsonb, 'Spring Steel Headband, Knurled Brass Hardware, Soft PU Pads'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-pure-desk-listening-edition', 'KV-AUD-716', 'Pure Acoustic Focus Set', 'Low-Latency Wireless Desk Headphones', 'Minimal matte acoustic headphones tuned specifically for vocal clarity, deep work playlists, and video calls. Includes a crisp hard-shell travel pouch and braided USB-C charging tether.', 'audio', 6999, 8299, '8518', 18, 31, false, true, '["https://images.unsplash.com/photo-1505740106531-4243f3831c78?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#111111","sku_suffix":"OBS"},{"name":"Ash White","hex":"#E6E4DF","sku_suffix":"WHT"}]'::jsonb, '[{"label":"Latency","value":"< 45 ms Low-Latency Studio Mode"},{"label":"Battery","value":"36 Hours Continuous Playback"},{"label":"Microphones","value":"Dual ENC Beamforming Array"},{"label":"Weight","value":"215 g Ultra-Light Clamping Force"}]'::jsonb, 'Matte ABS Shell, Aluminum Swivel Caps, Breathable Mesh'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-cantilever-architect-task-lamp', 'KV-LGT-717', 'Cantilever Architect Desk Lamp', 'High-CRI 97+ Articulated Studio Task Light', 'Weighted matte steel lamp with dual tension-balanced arms that float effortlessly above drafting tables and monitors. Stepless dimming and 2700K–5000K color temperature shifting reduce eye strain across long nights.', 'lighting', 5999, 6999, '9405', 12, 21, true, true, '["https://images.unsplash.com/photo-1520341043296-d818239f86f2?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Matte Obsidian","hex":"#111111","sku_suffix":"OBS"},{"name":"Raw Aluminum","hex":"#C2C2BC","sku_suffix":"ALU"}]'::jsonb, '[{"label":"Color Accuracy","value":"CRI 97+ · R9 > 90 Studio Grade"},{"label":"Color Temp","value":"2700K Warm – 5000K Daylight"},{"label":"Brightness","value":"Up to 900 lm Flicker-Free LED"},{"label":"Reach","value":"580 mm Dual-Pivot Arm Span"}]'::jsonb, 'Powder-Coated Steel, Cast Iron Base, Micro-Prismatic Diffuser'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-halo-monochrome-pendant-light', 'KV-LGT-718', 'Halo Monochrome Pendant Fixture', 'Spun Aluminum Architectural Ceiling Luminaire', 'Clean matte dome pendant spun from a single sheet of heavy-gauge aluminum with a warm glare-free inner reflector. Creates a focused pool of serene illumination above dining tables, conference desks, and home studios.', 'lighting', 6499, 7999, '9405', 12, 13, false, false, '["https://images.unsplash.com/photo-1627941927080-f1da52f4a40a?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Black / Chalk","hex":"#1A1A1A","sku_suffix":"BLK"},{"name":"Pure Matte White","hex":"#F1F0EB","sku_suffix":"WHT"}]'::jsonb, '[{"label":"Shade Diameter","value":"360 mm × 210 mm Height"},{"label":"Socket","value":"E27 Warm-Dim LED Compatible (Max 15W)"},{"label":"Cord Length","value":"1.8m Adjustable Braided Fabric Cord"},{"label":"Mount","value":"Flush Powder-Coated Ceiling Canopy"}]'::jsonb, 'Spun Aluminum Shade, Braided Cotton Cord, Steel Canopy'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-timber-ambient-glow-lamp', 'KV-LGT-719', 'Timber Ambient Desk Glow Lamp', 'Solid Ash Wood & Warm Diffused Accent Light', 'Hand-finished solid wood accent lamp engineered to cast calm indirect light behind monitors or across bedside shelves. Touch-capacitive brass dimmer remembers your last evening warmth level automatically.', 'lighting', 4499, 5299, '9405', 12, 24, true, false, '["https://images.unsplash.com/photo-1786522635241-95e7792f705f?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Smoked Walnut","hex":"#5A4131","sku_suffix":"WLN"},{"name":"Natural Ash","hex":"#D0B490","sku_suffix":"ASH"}]'::jsonb, '[{"label":"Light Output","value":"2200K–3000K Warm Ambient · 320 lm"},{"label":"Dimming","value":"Stepless Memory Touch Dimmer"},{"label":"Power","value":"USB-C 5V/2A Low-Draw LED Core"},{"label":"Dimensions","value":"220 × 110 × 265 mm"}]'::jsonb, 'Oiled Hardwood, Opal Acrylic Diffuser, Brushed Brass Switch'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

INSERT INTO public.products (
  slug, sku, name, subtitle, description, category_slug,
  price_inr, compare_at_price_inr, hsn_code, gst_rate, stock,
  is_featured, is_bestseller, images, variants, specs, materials
) VALUES (
'kova-duo-studio-table-lamp-series', 'KV-LGT-720', 'Linear Studio Table Lamp', 'Minimal Matte White Diffuser Desk Luminaire', 'Soft architectural luminaire proportioned for shared studio benches and reading nooks. Even edge-lit optics eliminate harsh screen glare while lending a refined Scandinavian calm to any room.', 'lighting', 3999, 4799, '9405', 12, 29, false, false, '["https://images.unsplash.com/photo-1777734583651-d0fdf3d71a8d?auto=format&fit=crop&w=1000&q=80"]'::jsonb, '[{"name":"Chalk White","hex":"#F2F1EC","sku_suffix":"WHT"},{"name":"Warm Taupe","hex":"#A9A196","sku_suffix":"TPE"}]'::jsonb, '[{"label":"Color Temp","value":"3000K Neutral Warm White"},{"label":"CRI Rating","value":"CRI 95+ Anti-Flicker Driver"},{"label":"Footprint","value":"140 mm Compact Weighted Base"},{"label":"Warranty","value":"2-Year KOVA Studio Hardware Warranty"}]'::jsonb, 'Powder-Coated Aluminum, Frosted Polycarbonate Dome'
) ON CONFLICT (slug) DO UPDATE SET
  images = EXCLUDED.images,
  variants = EXCLUDED.variants,
  specs = EXCLUDED.specs,
  materials = EXCLUDED.materials,
  subtitle = EXCLUDED.subtitle,
  description = EXCLUDED.description,
  updated_at = now();

COMMIT;
