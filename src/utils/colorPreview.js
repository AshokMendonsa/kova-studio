// Subject-matched photography pools + color-finish preview engine for KOVA products

export const COLOR_CATEGORIES = [
  { id: 'all', label: 'All Finishes', swatch: null },
  { id: 'black', label: 'Obsidian / Black', swatch: '#141414' },
  { id: 'silver', label: 'Silver / Slate', swatch: '#9A9B9E' },
  { id: 'white', label: 'Chalk / White', swatch: '#EFECE6' },
  { id: 'earth', label: 'Oak / Stone', swatch: '#B8A895' },
  { id: 'sage', label: 'Sage / Olive', swatch: '#2D4A3E' },
];

export function classifyVariantColor(variant) {
  if (!variant) return 'black';
  const name = String(variant.name || '').toLowerCase();
  const hex = String(variant.hex || '').toLowerCase();

  if (/sage|olive|moss|forest|green/.test(name) || hex === '#2d4a3e') return 'sage';
  if (/white|chalk|ivory|cream/.test(name) || hex === '#efece6' || hex === '#edeae4') return 'white';
  if (/oak|ash|stone|sand|wood|brass|tan|leather|warm|copper/.test(name) || ['#4a3b32', '#d6c8b4', '#b8b3a8', '#d8d2c7'].includes(hex)) {
    return 'earth';
  }
  if (/silver|slate|grey|gray|ti|titanium|graphite|steel/.test(name) || ['#c8c8c2', '#8f8e89', '#52524e', '#3a3a38'].includes(hex)) {
    return 'silver';
  }
  return 'black';
}

export function findMatchingVariantIndex(product, colorCategoryId) {
  if (!colorCategoryId || colorCategoryId === 'all') return 0;
  const variants = product?.variants || [];
  const idx = variants.findIndex((v) => classifyVariantColor(v) === colorCategoryId);
  return idx >= 0 ? idx : 0;
}

export function matchesColorCategory(product, colorCategoryId) {
  if (!colorCategoryId || colorCategoryId === 'all') return true;
  return (product?.variants || []).some((v) => classifyVariantColor(v) === colorCategoryId);
}

export function getVariantPreviewStyle(variant, variantIdx = 0) {
  const family = classifyVariantColor(variant);
  if (variantIdx === 0 && family === 'black') {
    return {
      imageStyle: { filter: 'contrast(1.06) brightness(0.94)', transition: 'filter 300ms ease' },
      backdropColor: '#ECEAE4',
    };
  }

  switch (family) {
    case 'white':
      return {
        imageStyle: {
          filter: 'brightness(1.13) contrast(0.94) saturate(0.75)',
          transition: 'filter 300ms ease',
        },
        backdropColor: '#F6F5F1',
      };
    case 'silver':
      return {
        imageStyle: {
          filter: 'saturate(0.35) contrast(1.08) brightness(1.05)',
          transition: 'filter 300ms ease',
        },
        backdropColor: '#EAECEF',
      };
    case 'sage':
      return {
        imageStyle: {
          filter: 'sepia(0.22) hue-rotate(95deg) saturate(0.95) brightness(0.93)',
          transition: 'filter 300ms ease',
        },
        backdropColor: '#E3EAE5',
      };
    case 'earth':
      return {
        imageStyle: {
          filter: 'sepia(0.24) saturate(1.08) brightness(1.02)',
          transition: 'filter 300ms ease',
        },
        backdropColor: '#F1ECE4',
      };
    case 'black':
    default:
      return {
        imageStyle: {
          filter: 'contrast(1.1) brightness(0.88) saturate(0.85)',
          transition: 'filter 300ms ease',
        },
        backdropColor: '#E5E3DD',
      };
  }
}

const SUBJECT_POOLS = {
  bottle: [
    'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1570831739435-6601aa3fa4fb?auto=format&fit=crop&w=1000&q=80',
  ],
  wallet: [
    'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=80',
  ],
  backpack: [
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80',
  ],
  tote_duffel: [
    'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1000&q=80',
  ],
  headphones: [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80',
  ],
  earbuds: [
    'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1000&q=80',
  ],
  speaker: [
    'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1558089687-f282ffcbc126?auto=format&fit=crop&w=1000&q=80',
  ],
  microphone: [
    'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1589903308904-1010c2294adc?auto=format&fit=crop&w=1000&q=80',
  ],
  lamp_desk: [
    'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80',
  ],
  lamp_ambient: [
    'https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80',
  ],
  lamp_minimal: [
    'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
  ],
  keyboard: [
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=1000&q=80',
  ],
  stationery: [
    'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80',
  ],
  notebook: [
    'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80',
  ],
  monitor_desk: [
    'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80',
  ],
  laptop_stand: [
    'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=80',
  ],
  desk_mat: [
    'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
  ],
  charger_power: [
    'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=1000&q=80',
  ],
  hub_dock: [
    'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=80',
  ],
  cable_hardware: [
    'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
  ],
};

/**
 * Matches product title, subtitle, and category to the most accurate photography pool.
 */
export function resolveMatchedProductImages(product, fallbackIdx = 0) {
  const text = `${product?.name || ''} ${product?.subtitle || ''}`.toLowerCase();
  const cat = product?.category_slug || '';

  let pool = null;
  if (/bottle|vessel|hydro|flask/.test(text)) pool = SUBJECT_POOLS.bottle;
  else if (/wallet|passport|card sleeve|key|carabiner|airtag/.test(text)) pool = SUBJECT_POOLS.wallet;
  else if (/tote|duffel|brief|umbrella|camera|packing|dopp|strap/.test(text)) pool = SUBJECT_POOLS.tote_duffel;
  else if (/pack|sling|folio|sleeve|pouch/.test(text) && cat === 'carry') pool = SUBJECT_POOLS.backpack;
  else if (/mic|boom|shock mount|xlr|broadcast/.test(text)) pool = SUBJECT_POOLS.microphone;
  else if (/speaker|monitor|cube|wedge|diffuser|acoustic hexagon|dac|volume/.test(text) && cat === 'audio') {
    pool = SUBJECT_POOLS.speaker;
  } else if (/bud|iem|ear|anc/.test(text) && /iem|bud|ear/.test(text)) pool = SUBJECT_POOLS.earbuds;
  else if (/headphone|can/.test(text) || cat === 'audio') pool = SUBJECT_POOLS.headphones;
  else if (/bulb|lantern|candle|sunset|puck|strip|sconce/.test(text)) pool = SUBJECT_POOLS.lamp_ambient;
  else if (/orb|dome|pendant|floor|cube glow/.test(text)) pool = SUBJECT_POOLS.lamp_minimal;
  else if (cat === 'lighting' || /lamp|light|beam|dimmer/.test(text)) pool = SUBJECT_POOLS.lamp_desk;
  else if (/keyboard|wrist rest|macro pad|switch|keycap/.test(text)) pool = SUBJECT_POOLS.keyboard;
  else if (/book|journal|folio a5|card block|coaster|memo/.test(text)) pool = SUBJECT_POOLS.notebook;
  else if (/pen|pencil|ruler|scale|cup|tray/.test(text)) pool = SUBJECT_POOLS.stationery;
  else if (/monitor|shelf|arm|divider/.test(text)) pool = SUBJECT_POOLS.monitor_desk;
  else if (/laptop|tablet|riser|dock/.test(text) && /laptop|tablet|riser/.test(text)) pool = SUBJECT_POOLS.laptop_stand;
  else if (/charger|gan|power bank|magsafe|qi2|surge|adapter/.test(text)) pool = SUBJECT_POOLS.charger_power;
  else if (/hub|dock|nvme|reader|ethernet|meter/.test(text)) pool = SUBJECT_POOLS.hub_dock;
  else if (/cable|displayport|usb4|clip|webcam/.test(text)) pool = SUBJECT_POOLS.cable_hardware;
  else if (cat === 'workspace') pool = SUBJECT_POOLS.desk_mat;
  else if (cat === 'tech') pool = SUBJECT_POOLS.charger_power;
  else if (cat === 'carry') pool = SUBJECT_POOLS.backpack;
  else pool = SUBJECT_POOLS.desk_mat;

  return fallbackIdx % 2 === 1 ? [pool[1], pool[0]] : [pool[0], pool[1]];
}
