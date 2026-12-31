/**
 * Builds rich, category-aware technical metadata, warranty terms, box contents,
 * care guidance, compliance info, and Indian Consumer Protection (E-Commerce) Rules 2020
 * legal disclosures for every product across the KOVA catalog.
 */

const CATEGORY_PROFILES = {
  workspace: {
    label: 'Workspace Architecture',
    warrantyYears: '2-Year',
    warrantyTitle: '2-Year Structural & Finish Warranty',
    warrantySummary:
      'Covers structural defects, delamination, weld/hardware failures, and abnormal surface wear under normal indoor desk use.',
    certifications: 'FSC Timber / RoHS Surface Coatings · ISO 9001 Studio QC',
    origin: 'Designed in Bengaluru · Crafted in India',
    boxContents: [
      'Primary workspace object (individually inspected)',
      'Protective unbleached cotton dust sleeve',
      'Micro-beveled cork/felt mounting pads (where applicable)',
      'Care card, hardware hex key (if modular) & GST warranty certificate',
    ],
    careGuide:
      'Wipe anodized aluminum, oak, or matte steel surfaces with a dry microfiber cloth. Avoid ammonia or alcohol-based sprays. Keep natural wool felt and timber away from standing moisture and prolonged direct sunlight.',
    dispatchSla: 'Dispatches within 24–48 business hours',
    returnDays: 14,
  },
  tech: {
    label: 'Precision Power & Tech',
    warrantyYears: '2-Year',
    warrantyTitle: '2-Year Hardware Replacement Warranty',
    warrantySummary:
      'Covers internal GaN/IC controller failure, port malfunctions, firmware defects, and manufacturing faults with direct swap-out replacement.',
    certifications: 'BIS IS 13252 Certified · CE · RoHS · Over-Current & Thermal Guard',
    origin: 'Engineered in Bengaluru · BIS-Certified Assembly',
    boxContents: [
      'Main hardware unit (serial-stamped for warranty lookup)',
      'Braided USB-C / power tether or region prong set (model-specific)',
      'Quick-start safety & power-allocation leaflet',
      'Digital GST Tax Invoice & 2-year warranty registration',
    ],
    careGuide:
      'Ensure unobstructed airflow during sustained high-wattage loads. Use certified PD cables rated for your device wattage. Unplug during severe voltage storms and wipe vents periodically with a dry brush.',
    dispatchSla: 'Dispatches within 24 business hours (QC tested)',
    returnDays: 14,
  },
  carry: {
    label: 'Everyday Carry Systems',
    warrantyYears: '2-Year',
    warrantyTitle: '2-Year Stitch, Zipper & Hardware Warranty',
    warrantySummary:
      'Covers YKK zipper failures, strap anchor detachment, anodized buckle defects, and premature seam separation during daily transit.',
    certifications: 'PFAS-Free DWR Shell · YKK AquaGuard Spec · GRS Recycled Fabric',
    origin: 'Patterned in Bengaluru · Small-Batch Crafted in India',
    boxContents: [
      'Main carry piece with protective tissue shape insert',
      'Removable sternum/strap organizers (pack-specific)',
      'Recycled dust bag for off-season storage',
      'Serial care tag & 2-year hardware warranty card',
    ],
    careGuide:
      'Spot-clean ballistic nylon and canvas with lukewarm water and mild soap; air-dry flat away from direct heat. Condition vegetable-tanned leather tabs every 6–12 months with neutral beeswax balm.',
    dispatchSla: 'Dispatches within 24–48 business hours',
    returnDays: 14,
  },
  audio: {
    label: 'Reference Acoustics',
    warrantyYears: '2-Year',
    warrantyTitle: '2-Year Acoustic Driver & Electronics Warranty',
    warrantySummary:
      'Covers driver imbalance, ANC/DSP circuitry issues, Bluetooth module failure, and battery degradation below 75% capacity within 24 months.',
    certifications: 'WPC / BIS Certified · RoHS · Hi-Res Audio Spec Compliant',
    origin: 'Tuned in Bengaluru · Precision Acoustic Assembly',
    boxContents: [
      'Audio unit (channel-matched and acoustic-verified)',
      'Hard-shell / woven travel case',
      'Detachable audio cable & USB-C charging tether',
      'Acoustic curve card, ear-tip/pad guide & 2-year warranty card',
    ],
    careGuide:
      'Store inside the included case after travel. Wipe ear cushions and grilles lightly with a dry lint-free cloth—never submerge meshes. Recharge lithium cells between 20%–85% for maximum long-term cycle life.',
    dispatchSla: 'Dispatches within 24 business hours (audio QC checked)',
    returnDays: 14,
  },
  lighting: {
    label: 'Architectural Lighting',
    warrantyYears: '2-Year',
    warrantyTitle: '2-Year LED Optical & Driver Warranty',
    warrantySummary:
      'Covers LED module flicker, dimmer switch malfunction, power driver faults, and pivot joint droop under normal indoor operation.',
    certifications: 'BIS IS 10322 Certified · Flicker-Free IEEE 1789 · CRI 95–97+ Spec',
    origin: 'Designed in Bengaluru · Optical Assembly in India',
    boxContents: [
      'Luminaire assembly with factory-calibrated diffuser',
      'Low-noise power adapter / braided USB-C cable',
      'Mounting base / desk clamp (lamp-specific)',
      'Optical CRI spec sheet & 2-year driver warranty card',
    ],
    careGuide:
      'Disconnect power before cleaning. Dust diffusers and matte shades with a soft microfiber cloth; never use abrasive polishes on spun aluminum or oiled hardwood. Avoid enclosed high-heat spaces.',
    dispatchSla: 'Dispatches within 24–48 business hours (burn-in tested)',
    returnDays: 14,
  },
};

export function getProductTechnicalDetails(product = {}, storeSettings = {}) {
  const catKey = String(product.category_slug || 'workspace').toLowerCase();
  const profile = CATEGORY_PROFILES[catKey] || CATEGORY_PROFILES.workspace;

  const baseSpecs = Array.isArray(product.specs) ? product.specs : [];
  const enrichedSpecs = [
    ...baseSpecs,
    { label: 'SKU / Model Code', value: product.sku || 'KOVA-STD' },
    { label: 'Category', value: profile.label },
    { label: 'Compliance & QC', value: profile.certifications },
    { label: 'HSN / GST Slab', value: `HSN ${product.hsn_code || '8504'} · ${product.gst_rate ?? 18}% GST` },
    { label: 'Warranty Period', value: `${profile.warrantyYears} Studio Warranty` },
    { label: 'Country of Origin', value: profile.origin },
  ];

  const warrantyExclusions = [
    'Accidental drops, liquid ingress beyond stated IP rating, or power surges from non-certified adapters',
    'Unauthorized third-party disassembly, firmware modification, or cosmetic patina on leather/brass',
    'Normal consumable wear on ear cushions, cables, or batteries after the warranty period',
  ];

  const manufacturerInfo = {
    legalName: storeSettings?.legal_name || 'KOVA Essentials Private Limited',
    gstin: storeSettings?.gstin || '29AABCK4829L1Z5',
    address: storeSettings?.business_address || '42 Indiranagar 100 Feet Road, Bengaluru 560038',
    state: storeSettings?.store_state || 'Karnataka',
    email: storeSettings?.support_email || 'care@kova.studio',
    phone: storeSettings?.support_phone || '+91 80 4120 8890',
    origin: profile.origin,
  };

  return {
    ...profile,
    enrichedSpecs,
    warrantyExclusions,
    manufacturerInfo,
  };
}
