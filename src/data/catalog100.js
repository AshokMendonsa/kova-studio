// 100 curated KOVA minimalist products (20 per category: workspace, tech, carry, audio, lighting)
import { resolveMatchedProductImages } from '../utils/colorPreview.js';

const CATEGORY_CONFIG = {
  workspace: {
    prefix: 'WRK',
    hsn: '9403',
    gst: 18,
    materials: 'Bead-Blasted 6061 Aluminum, FSC Solid Oak & Merino Wool Felt',
    images: [
      'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80',
    ],
    items: [
      ['Monolith Vertical Laptop Dock', 'Weighted CNC Aluminum Upright Stand', 3999],
      ['Kanso Oak Wrist Rest', 'Ergonomic 65% / 75% Mechanical Keyboard Support', 2499],
      ['Linear Magnetic Cable Bar', 'Self-Adhesive Steel Desk Channel + 4 Anchors', 1799],
      ['Atelier Valet Catchall Tray', 'Milled Aluminum & Microsuede Lined Organizer', 2899],
      ['Axis Single Monitor Arm', 'Gas-Spring Articulated VESA Mount', 9499],
      ['Nordic Acoustic Desk Divider', '12mm Compressed PET Felt Privacy Screen', 4499],
      ['Studio Headphone Arc Stand', 'Bent Anodized Aluminum & Silicone Cradle', 3299],
      ['Grid Architectural Desk Pad', 'Full-Grain Matte Leather 800×400mm Blotter', 4999],
      ['Tactile Rotary Macro Pad', 'QMK/VIA Programmable CNC Aluminum Knob Deck', 5999],
      ['Horizon Brass Scale Ruler', 'Solid Unlacquered 300mm Metric Drafting Scale', 1599],
      ['Modular Pen & Tool Cup', 'Stackable Concrete & Cork Desk Vessel', 1499],
      ['Vesper Laptop Riser Pro', 'Collapsible 15° Angled Cooling Elevation Frame', 3699],
      ['Index Business Card Block', 'Weighted Machined Steel Display Plinth', 1299],
      ['Folio A5 Hardcover Grid Book', '120gsm Munken Cream Thread-Bound Journal', 1199],
      ['Orbit Under-Desk Cable Tray', 'Powder-Coated Steel Concealed Power Spine', 2699],
      ['Slate Stone Coaster Set (4x)', 'Honed Natural Basalt with Cork Backing', 999],
      ['Frame Magnetic Memo Rail', 'Brushed Steel Wall & Partition Strip', 2199],
      ['Studio Paper & Document Tray', 'Smoked Ash & Matte Steel Stackable Tier', 3899],
      ['Precision Switch & Keycap Kit', 'Titanium Puller + Anodized Lubricant Tray', 1899],
      ['Drafting Mechanical Pencil 0.5', 'Knurled Brass Grip & Zero-Play Chuck', 2299],
    ],
  },
  tech: {
    prefix: 'TCH',
    hsn: '8504',
    gst: 18,
    materials: 'CNC 6061 Aluminum, Aramid-Braided Nylon & Gallium Nitride Core',
    images: [
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80',
    ],
    items: [
      ['Flux GaN 65W Travel Block', 'Foldable Dual USB-C PD 3.0 Pocket Charger', 3299],
      ['Titan GaN 140W Studio Brick', 'PD 3.1 EPR Fast Power for 16" Workstations', 7499],
      ['Kevlar 240W USB-C Cable (2m)', 'E-Marker Chip · Anodized Aluminum Collars', 1499],
      ['Halo Qi2 MagSafe Stand', '15W Cryo-Cooled Weighted Desk Dock', 4999],
      ['Vault M.2 NVMe Enclosure', '10Gbps Tool-Free Finned Aluminum SSD Case', 3499],
      ['Pulse 7-in-1 USB-C Hub Mini', '4K60 HDMI · 100W Pass-Through · SD UHS-II', 3999],
      ['Nomad Universal GaN Adapter', '150+ Country Slide-Lock with 3× USB-C', 4299],
      ['Apex 3-in-1 Foldable Pad', 'Travel Qi2 Charger for Phone, Watch & Buds', 5999],
      ['Vector Right-Angle USB4 Cable', '40Gbps 8K60 Display + 240W Short Link (0.5m)', 1899],
      ['Grid 6-Outlet Surge Strip', 'Matte Polycarbonate Desk Power Bar + USB-C', 4599],
      ['Aperture CNC Webcam Cover', '0.6mm Ultra-Thin Machined Titanium Slider', 899],
      ['Core 20,000mAh PD Power Bank', '100W Bi-Directional Airline-Safe Cell', 6999],
      ['Studio MagSafe Car Mount', 'CNC Aluminum Vent & Dash Magnetic Lock', 2499],
      ['Link 2.5GbE USB-C Ethernet', 'Passive Cooled Aluminum Network Adapter', 2199],
      ['Clarity OLED USB Power Meter', 'Real-Time Wattage & Voltage Diagnostics', 1999],
      ['Braid DisplayPort 1.4 Cable', '8K60 / 4K144Hz Shielded Studio Lead (2m)', 1699],
      ['Pod MagSafe Desk Puck', 'Weighted Silicone & Steel Wireless Pad', 2799],
      ['Deck Aluminum Tablet Stand', 'Dual-Hinge 360° Drafting & Reference Arm', 4199],
      ['Micro-Reader SD + CFexpress', 'UHS-II Dual-Slot High-Speed Offload Dock', 3799],
      ['Anchor Magnetic Cable Clips (3x)', 'Weighted Machined Steel Cord Keepers', 1199],
    ],
  },
  carry: {
    prefix: 'CRY',
    hsn: '4202',
    gst: 18,
    materials: '1680D Recycled Ballistic Cordura®, YKK® AquaGuard & Fidlock®',
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
    ],
    items: [
      ['Commuter 18L Everyday Pack', 'Suspended 16" Laptop Bay & Clamshell Open', 12999],
      ['Tech Dopp & Cable Folio', 'Accordion Ripstop Pockets with Elastic Loops', 2999],
      ['Cipher RFID Aluminum Wallet', 'CNC Machined 8-Card Ejector + Cash Strap', 2799],
      ['Transit Crossbody Pouch 2.5L', 'Ultra-Light X-Pac VX21 Pocket Relocator', 3899],
      ['Nomad Magnetic Folio 16"', 'Waxed Organic Canvas & Microsuede Sleeve', 3499],
      ['Atelier Passport & Boarding Case', 'Vegetable-Tanned Leather & Micro-Pen Slot', 3199],
      ['Pivot Titanium Key Organizer', 'Silent Grade-5 Stack for 2–8 Keys', 2299],
      ['Studio Modular Tote 14L', 'Stand-Up Ballistic Base with Padded Tech Sleeve', 6999],
      ['Compression Packing Cubes (3x)', 'Ultralight 70D Ripstop Nylon Travel Set', 2699],
      ['Wash Minimalist Dopp Kit', 'Waterproof TPU Liner & Wide Lay-Flat Zip', 3299],
      ['Field Tool & Roll Organizer', 'Waxed Canvas 6-Slot Everyday Utility Roll', 2499],
      ['Weekender 32L Cabin Duffel', 'Overhead-Compliant Carry-On with Shoe Bay', 14999],
      ['Carabiner Grade-5 Titanium Clip', 'Wire-Gate CNC Everyday Key Anchor', 1499],
      ['Beacon AirTag Armor Case', 'Machined Aluminum & Paracord Loop', 1299],
      ['Canopy Compact Storm Umbrella', 'Carbon-Fiber Ribs & Teflon Pongee Canopy', 2899],
      ['Utility Crossbody Strap', 'Quick-Adjust Nylon Webbing + Fidlock Snap', 1999],
      ['Lens & Camera Cube Insert', 'Padded Divider Pod for Mirror-Less Kits', 3599],
      ['Hydro Vessel 950ml Matte', 'Double-Wall Vacuum Insulated Field Bottle', 2599],
      ['Courier Messenger Brief 12L', 'Convertible Briefcase & Shoulder Carry', 9999],
      ['Slim Card Sleeve Vegetable Tan', '3-Slot Hand-Burnished Edge Pocket Wallet', 1899],
    ],
  },
  audio: {
    prefix: 'AUD',
    hsn: '8518',
    gst: 18,
    materials: 'CNC Acoustic Aluminum, Beryllium Drivers & Acoustic Foam',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1000&q=80',
    ],
    items: [
      ['Monolith Nearfield Monitors (Pair)', '4" Kevlar Woofer · Class-D Bi-Amped', 24999],
      ['Air True Wireless Reference Buds', 'Hybrid ANC · Multipoint · Qi2 Case', 11999],
      ['Dac-01 Desktop USB-C Amp', 'ESS Sabre 32-Bit DAC with Knurled Gain Dial', 8499],
      ['Planar Studio IEM Monitors', '14.2mm Planar Magnetic · Detachable MMCX', 9999],
      ['Broadcast Cardioid USB Mic', 'Zero-Latency Monitoring & Built-In Pop Filter', 7999],
      ['Low-Profile Desk Mic Boom Arm', 'Hidden Internal Cable Routing & Clamp', 4999],
      ['Pulse Portable Bluetooth Cube', 'Anodized Grille · 18h Playtime · IP67', 6499],
      ['Isolation Speaker Wedge Pads', 'High-Density 50kg/m³ Acoustic Decouplers', 1699],
      ['Balanced 4.4mm Braided Lead', '8-Core Silver-Plated OFC Headphone Cable', 2999],
      ['Pocket USB-C Hi-Res Dongle', '32-bit/384kHz CX31993 Inline DAC Adapter', 1799],
      ['Acoustic Hexagon Wall Tiles (6x)', 'Beveled Sound-Absorbing Charcoal Felt', 3499],
      ['Vault Hard-Shell Audio Case', 'Compression-Molded EVA for Over-Ear Cans', 1999],
      ['Knurled Desktop Volume Hub', 'USB-HID Lossless Hardware Rotary Controller', 2799],
      ['Studio Open-Back Mixing Cans', '50mm Neodymium Planar Reference Fit', 16999],
      ['Tactile Ear-Tip Memory Pack', '3 Pairs Slow-Rebound Acoustic Foam Tips', 999],
      ['XLR Studio Interface 2×2', 'Ultra-Low-Noise Preamps & 48V Phantom', 12499],
      ['Braided Aux 3.5mm Studio Lead', 'Gold-Plated TRS Connectors (1.5m)', 1199],
      ['Condenser Shock Mount Spider', 'Machined Metal Anti-Vibration Cradle', 2199],
      ['Optical TOSLINK Reference Cable', '2m Jacketed Fiber Digital Audio Link', 1399],
      ['Acoustic Timber Diffuser Panel', 'Solid Ash Wood Slats on Recycled Felt Backing', 5999],
    ],
  },
  lighting: {
    prefix: 'LGT',
    hsn: '9405',
    gst: 18,
    materials: 'Extruded Anodized Aluminum, Optical PMMA & Cast Iron Base',
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1000&q=80',
    ],
    items: [
      ['Beam Asymmetric Monitor Bar', 'Zero-Glare Screen Light + Wireless Puck Dial', 5499],
      ['Cylinder Cordless Table Lamp', 'Touch Dimming · 40h USB-C Rechargeable Cell', 4299],
      ['Arc Architectural Floor Lamp', '165cm Minimalist Column with Warm-Dim LED', 17999],
      ['Beacon Brass Bedside Lantern', '2200K–3000K Candle-Warm Portable Glow', 6299],
      ['Linear Magnetic Under-Shelf Bar', 'Motion-Sensed CRI 95+ Aluminum Strip (60cm)', 2699],
      ['Studio Clamp Drafting Lamp', '3-Axis Counterbalanced Desk Clamp Optics', 7999],
      ['Orb Opal Frosted Glass Sphere', 'Hand-Blown Matte Diffuser on Stone Base', 5299],
      ['Sconce Minimalist Wall Washer', 'Up/Down Indirect Architectural Aluminum Fixture', 6999],
      ['Folio Clip-On Book Light', 'Amber Blue-Light-Free 1800K Night Reader', 1599],
      ['Pendant Linear Studio Bar', '120cm Suspended Aluminum Task Luminaire', 14999],
      ['Monolith Bedside Cube Glow', 'Smoked Walnut & Warm Acrylic Ambient Light', 3499],
      ['Spot Accent Desk Projector', 'Precision 24° Optical Glass Lens Task Light', 4799],
      ['Halo Ring Creator Key Light', 'CRI 98+ Bi-Color Softbox with Desk Stand', 6499],
      ['Dusk Sunset Ambient Projector', '2700K–1900K Optical Horizon Gradient Lamp', 2999],
      ['Smart CRI-98 E27 Filament Bulb', 'Flicker-Free Warm-Dim Studio Replacement', 1199],
      ['Puck Under-Cabinet Light Set (3x)', 'Magnetic USB-C Rechargeable Warm Strips', 2399],
      ['Nomad Leather-Handle Lantern', 'IP54 Outdoor & Patio Cordless Ambient Light', 4999],
      ['Ceramic Matte Dome Table Lamp', 'Slip-Cast Stoneware Shade · Linen Cord', 7499],
      ['Task Slim Aluminum Spotlight', 'Magnetic Rail Mount Focused Reading Beam', 3899],
      ['Rotary Brass Inline Dimmer', 'Heavy Knurled Solid Brass Cord Controller', 1899],
    ],
  },
};

const VARIANT_SETS = [
  [
    { name: 'Matte Obsidian', hex: '#111111', sku_suffix: 'OBS' },
    { name: 'Raw Silver', hex: '#C8C8C2', sku_suffix: 'SLV' },
  ],
  [
    { name: 'Charcoal', hex: '#2A2A2A', sku_suffix: 'CHR' },
    { name: 'Warm Stone', hex: '#B8B3A8', sku_suffix: 'STN' },
  ],
  [
    { name: 'Obsidian', hex: '#111111', sku_suffix: 'OBS' },
    { name: 'Deep Sage', hex: '#2D4A3E', sku_suffix: 'SGE' },
    { name: 'Chalk Matte', hex: '#EDEAE4', sku_suffix: 'CHK' },
  ],
  [
    { name: 'Graphite', hex: '#3A3A38', sku_suffix: 'GRP' },
    { name: 'Sandstone', hex: '#D8D2C7', sku_suffix: 'SND' },
  ],
];

function buildExtra100Products() {
  const list = [];
  let index = 11;

  Object.entries(CATEGORY_CONFIG).forEach(([categorySlug, cfg]) => {
    cfg.items.forEach(([name, subtitle, price], itemIdx) => {
      const slugBase = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const id = `prod-${String(index).padStart(3, '0')}`;
      const sku = `KV-${cfg.prefix}-${String(600 + itemIdx + 1)}`;
      const variants = VARIANT_SETS[(index + itemIdx) % VARIANT_SETS.length];
      const [imgA, imgB] = resolveMatchedProductImages(
        { name, subtitle, category_slug: categorySlug, variants },
        itemIdx
      );
      const hasCompare = itemIdx % 3 === 0;
      // Keep a balanced mix of stock levels including a few low-stock SKUs
      const stock = itemIdx % 9 === 0 ? 5 : 14 + ((index * 7 + itemIdx * 3) % 45);

      list.push({
        id,
        slug: `${slugBase}-${index}`,
        sku,
        name,
        subtitle,
        description: `${name} (${subtitle}) is engineered under KOVA's functional hyper-minimalism philosophy—combining tight machining tolerances, zero visual clutter, and durable architectural finishes for daily focus.`,
        category_slug: categorySlug,
        price_inr: price,
        compare_at_price_inr: hasCompare ? Math.round(price * 1.15) : null,
        hsn_code: cfg.hsn,
        gst_rate: cfg.gst,
        stock,
        is_featured: itemIdx < 2,
        is_bestseller: itemIdx === 0,
        images: [imgA, imgB],
        variants,
        specs: [
          { label: 'Series', value: `Collection 04 · ${categorySlug.toUpperCase()}` },
          { label: 'SKU Base', value: sku },
          { label: 'HSN / Tax', value: `HSN ${cfg.hsn} (${cfg.gst}% GST)` },
          { label: 'Warranty', value: '2-Year KOVA Studio Coverage' },
        ],
        materials: cfg.materials,
      });

      index += 1;
    });
  });

  return list;
}

export const EXTRA_100_PRODUCTS = buildExtra100Products();
