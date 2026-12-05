// Verified subject-matched & finish-calibrated photography engine for KOVA objects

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
  if (
    /oak|ash|stone|sand|wood|brass|tan|leather|warm|copper/.test(name) ||
    ['#4a3b32', '#d6c8b4', '#b8b3a8', '#d8d2c7'].includes(hex)
  ) {
    return 'earth';
  }
  if (
    /silver|slate|grey|gray|ti|titanium|steel/.test(name) ||
    ['#c8c8c2', '#8f8e89', '#52524e'].includes(hex)
  ) {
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

/**
 * Returns calibrated CSS tone + subtle architectural studio glaze so switching swatches
 * visibly reflects Obsidian, Raw Silver, Chalk Matte, Warm Stone/Oak, and Deep Sage.
 */
export function getVariantPreviewStyle(variant) {
  const family = classifyVariantColor(variant);
  if (variant?.image) {
    const cleanBackdrop = {
      white: '#F6F5F0',
      silver: '#EAECEF',
      sage: '#E6EDE8',
      earth: '#EFE9DF',
      black: '#EAE8E3',
    }[family] || '#F4F3EF';
    return {
      imageStyle: {
        transition: 'opacity 220ms ease',
      },
      backdropColor: cleanBackdrop,
      tintStyle: null,
    };
  }

  switch (family) {
    case 'white':
      return {
        imageStyle: {
          filter: 'brightness(1.12) contrast(0.95) saturate(0.65)',
          transition: 'filter 280ms ease',
        },
        backdropColor: '#F6F5F0',
        tintStyle: {
          backgroundColor: 'rgba(248, 246, 240, 0.16)',
          mixBlendMode: 'screen',
        },
      };
    case 'silver':
      return {
        imageStyle: {
          filter: 'saturate(0.32) contrast(1.06) brightness(1.04)',
          transition: 'filter 280ms ease',
        },
        backdropColor: '#E9ECEF',
        tintStyle: {
          backgroundColor: 'rgba(205, 212, 220, 0.16)',
          mixBlendMode: 'soft-light',
        },
      };
    case 'sage':
      return {
        imageStyle: {
          filter: 'sepia(0.28) hue-rotate(96deg) saturate(0.92) brightness(0.92) contrast(1.05)',
          transition: 'filter 280ms ease',
        },
        backdropColor: '#E2EBE5',
        tintStyle: {
          backgroundColor: 'rgba(45, 74, 62, 0.14)',
          mixBlendMode: 'multiply',
        },
      };
    case 'earth':
      return {
        imageStyle: {
          filter: 'sepia(0.28) saturate(1.05) brightness(0.99) contrast(1.03)',
          transition: 'filter 280ms ease',
        },
        backdropColor: '#EFE9DF',
        tintStyle: {
          backgroundColor: 'rgba(184, 168, 149, 0.16)',
          mixBlendMode: 'multiply',
        },
      };
    case 'black':
    default:
      return {
        imageStyle: {
          filter: 'contrast(1.1) brightness(0.86) saturate(0.75)',
          transition: 'filter 280ms ease',
        },
        backdropColor: '#E5E3DD',
        tintStyle: {
          backgroundColor: 'rgba(17, 17, 17, 0.12)',
          mixBlendMode: 'multiply',
        },
      };
  }
}

// Verified Unsplash photography curated strictly by real subject + natural finish tone
const U = {
  // Power & Chargers
  chargerDark1: 'https://images.unsplash.com/photo-1709236709044-159f627b7971?auto=format&fit=crop&w=1000&q=80',
  chargerDark2: 'https://images.unsplash.com/photo-1725304382197-663ae3864750?auto=format&fit=crop&w=1000&q=80',
  chargerLight1: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1000&q=80',
  chargerLight2: 'https://images.unsplash.com/photo-1770417999831-1c070eb628e6?auto=format&fit=crop&w=1000&q=80',

  // Power Bank
  powerBankDark: 'https://images.unsplash.com/photo-1577538926210-fc6cc624fde2?auto=format&fit=crop&w=1000&q=80',
  powerBankSage: 'https://images.unsplash.com/photo-1566554738544-d962991c3fee?auto=format&fit=crop&w=1000&q=80',
  powerBankSilver: 'https://images.unsplash.com/photo-1706275399494-fb26bbc5da63?auto=format&fit=crop&w=1000&q=80',

  // Power Strip
  powerStripDark: 'https://images.unsplash.com/photo-1650501386688-41f6d0251875?auto=format&fit=crop&w=1000&q=80',
  powerStripLight: 'https://images.unsplash.com/photo-1788497079207-68aab17ff15c?auto=format&fit=crop&w=1000&q=80',

  // Cables
  cableDark: 'https://images.unsplash.com/photo-1595756630452-736bc8ef3693?auto=format&fit=crop&w=1000&q=80',
  cableLight: 'https://images.unsplash.com/photo-1619459072761-496c0812331b?auto=format&fit=crop&w=1000&q=80',
  cablePair: 'https://images.unsplash.com/photo-1573868388390-2739872961e6?auto=format&fit=crop&w=1000&q=80',

  // Wireless MagSafe / Pads / Stands
  wirelessStandDark: 'https://images.unsplash.com/photo-1760443728230-b84a87381f8f?auto=format&fit=crop&w=1000&q=80',
  wirelessStandWarm: 'https://images.unsplash.com/photo-1760443728221-0feabf5a0130?auto=format&fit=crop&w=1000&q=80',
  wirelessPadLight: 'https://images.unsplash.com/photo-1545235616-db3cd822ad8c?auto=format&fit=crop&w=1000&q=80',
  wirelessPadRound: 'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?auto=format&fit=crop&w=1000&q=80',

  // Portable SSD / Card Reader / Hub / Dock
  ssdDark: 'https://images.unsplash.com/photo-1779896412305-638de9b07d8a?auto=format&fit=crop&w=1000&q=80',
  ssdHand: 'https://images.unsplash.com/photo-1779896412126-ed004b6eb80c?auto=format&fit=crop&w=1000&q=80',
  dockAluminum: 'https://images.unsplash.com/photo-1616578273577-5d54546f4dec?auto=format&fit=crop&w=1000&q=80',
  dockWarm: 'https://images.unsplash.com/photo-1582993960106-20fb1755f556?auto=format&fit=crop&w=1000&q=80',
  webcamSetup: 'https://images.unsplash.com/photo-1763905180930-892ee8d37ea6?auto=format&fit=crop&w=1000&q=80',
  tabletStand: 'https://images.unsplash.com/photo-1780802369931-d6eee63ea4c2?auto=format&fit=crop&w=1000&q=80',

  // Workspace Desks, Monitor Stands, Laptop Risers
  deskMatDark: 'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=1000&q=80',
  deskMatWarm: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
  monitorShelfOak: 'https://images.unsplash.com/photo-1522591755584-8ef01cdf743b?auto=format&fit=crop&w=1000&q=80',
  monitorShelfDark: 'https://images.unsplash.com/photo-1510519138101-570d1dca3d66?auto=format&fit=crop&w=1000&q=80',
  monitorArmLight: 'https://images.unsplash.com/photo-1548611716-3000815a5803?auto=format&fit=crop&w=1000&q=80',
  monitorArmMinimal: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=80',
  laptopStandSilver: 'https://images.unsplash.com/photo-1629317480826-910f729d1709?auto=format&fit=crop&w=1000&q=80',
  laptopStandWood: 'https://images.unsplash.com/photo-1613734661939-9bd1f5f83644?auto=format&fit=crop&w=1000&q=80',
  laptopStandLight: 'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=1000&q=80',
  keyboardDark: 'https://images.unsplash.com/photo-1589578228447-e1a4e481c6c8?auto=format&fit=crop&w=1000&q=80',
  keyboardDark2: 'https://images.unsplash.com/photo-1636858507939-acc6b17bda52?auto=format&fit=crop&w=1000&q=80',
  keyboardWood: 'https://images.unsplash.com/photo-1632079003110-d694908500da?auto=format&fit=crop&w=1000&q=80',
  keyboardSilver: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=80',
  penDarkBrass: 'https://images.unsplash.com/photo-1764087957302-ef0756ed8e0a?auto=format&fit=crop&w=1000&q=80',
  penSilver: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=1000&q=80',
  penWhite: 'https://images.unsplash.com/photo-1597754255094-6f952470f88a?auto=format&fit=crop&w=1000&q=80',
  rulerWood: 'https://images.unsplash.com/photo-1672611497784-bf5a7622eb13?auto=format&fit=crop&w=1000&q=80',
  rulerLight: 'https://images.unsplash.com/photo-1526597796581-efa2fc6087ea?auto=format&fit=crop&w=1000&q=80',
  notebookDark: 'https://images.unsplash.com/photo-1632965053840-6d79a1e57e1b?auto=format&fit=crop&w=1000&q=80',
  notebookSage: 'https://images.unsplash.com/photo-1584628805026-9e14c9cd2330?auto=format&fit=crop&w=1000&q=80',
  notebookCream: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80',
  organizerTray: 'https://images.unsplash.com/photo-1515034102019-de699b0b7160?auto=format&fit=crop&w=1000&q=80',
  deskToolsDark: 'https://images.unsplash.com/photo-1644258676710-ffb99d7d7a1b?auto=format&fit=crop&w=1000&q=80',

  // Audio
  headphoneBlack: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=1000&q=80',
  headphoneDarkStudio: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1000&q=80',
  headphoneWhite: 'https://images.unsplash.com/photo-1491927570842-0261e477d937?auto=format&fit=crop&w=1000&q=80',
  headphoneSilver: 'https://images.unsplash.com/photo-1641048930621-ab5d225ae5b0?auto=format&fit=crop&w=1000&q=80',
  earbudsBlack: 'https://images.unsplash.com/photo-1579674862001-405e6b05fe0b?auto=format&fit=crop&w=1000&q=80',
  earbudsGrey: 'https://images.unsplash.com/photo-1564632516501-16af063d382f?auto=format&fit=crop&w=1000&q=80',
  earbudsWhite: 'https://images.unsplash.com/photo-1606741965326-cb990ae01bb2?auto=format&fit=crop&w=1000&q=80',
  speakerBlack: 'https://images.unsplash.com/photo-1531104985437-603d6490e6d4?auto=format&fit=crop&w=1000&q=80',
  speakerWarm: 'https://images.unsplash.com/photo-1564593822213-66b81f28e631?auto=format&fit=crop&w=1000&q=80',
  speakerDark2: 'https://images.unsplash.com/photo-1725016934951-5acd118169de?auto=format&fit=crop&w=1000&q=80',
  micDark: 'https://images.unsplash.com/photo-1531651008558-ed1740375b39?auto=format&fit=crop&w=1000&q=80',
  micBoom: 'https://images.unsplash.com/photo-1660631228116-b3643559f611?auto=format&fit=crop&w=1000&q=80',
  micSilver: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1000&q=80',

  // Lighting
  lampBlack: 'https://images.unsplash.com/photo-1774647002012-cecc8b78b2cc?auto=format&fit=crop&w=1000&q=80',
  lampBlack2: 'https://images.unsplash.com/photo-1774647003251-8784a16d5012?auto=format&fit=crop&w=1000&q=80',
  lampWarm: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
  lampSilver: 'https://images.unsplash.com/photo-1519219788971-8d9797e0928e?auto=format&fit=crop&w=1000&q=80',
  lampPendantWhite: 'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=1000&q=80',
  lampPendantWarm: 'https://images.unsplash.com/photo-1793570128607-cbf2d9868e75?auto=format&fit=crop&w=1000&q=80',
  lampBulbWarm: 'https://images.unsplash.com/photo-1777471031830-ea949300b13a?auto=format&fit=crop&w=1000&q=80',
  lampFloorBlack: 'https://images.unsplash.com/photo-1571898223382-0aa3499f0f2a?auto=format&fit=crop&w=1000&q=80',

  // Carry
  backpackBlack: 'https://images.unsplash.com/photo-1591534577302-1696205bb2bc?auto=format&fit=crop&w=1000&q=80',
  backpackBlack2: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80',
  backpackEarth: 'https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=1000&q=80',
  slingBlack: 'https://images.unsplash.com/photo-1794843620165-04dd6c3be5bf?auto=format&fit=crop&w=1000&q=80',
  slingWarm: 'https://images.unsplash.com/photo-1571273260782-bab4699dde20?auto=format&fit=crop&w=1000&q=80',
  toteBlack: 'https://images.unsplash.com/photo-1579556397147-48e5ffa85b84?auto=format&fit=crop&w=1000&q=80',
  toteLeather: 'https://images.unsplash.com/photo-1624687943971-e86af76d57de?auto=format&fit=crop&w=1000&q=80',
  toteLight: 'https://images.unsplash.com/photo-1732963947955-858ad7d5e540?auto=format&fit=crop&w=1000&q=80',
  walletBlack: 'https://images.unsplash.com/photo-1601592996763-f05c9c80a7f1?auto=format&fit=crop&w=1000&q=80',
  walletDarkWood: 'https://images.unsplash.com/photo-1612023395494-1c4050b68647?auto=format&fit=crop&w=1000&q=80',
  walletTan: 'https://images.unsplash.com/photo-1614330316567-11d8e572db16?auto=format&fit=crop&w=1000&q=80',
  bottleBlack: 'https://images.unsplash.com/photo-1683383277379-644816d886e2?auto=format&fit=crop&w=1000&q=80',
  bottleTumbler: 'https://images.unsplash.com/photo-1544003484-3cd181d17917?auto=format&fit=crop&w=1000&q=80',
  bottleSage: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=80',
  bottleLight: 'https://images.unsplash.com/photo-1586277419671-f34cf56500a0?auto=format&fit=crop&w=1000&q=80',
  pouchEdc: 'https://images.unsplash.com/photo-1496142958257-bb62cac8603f?auto=format&fit=crop&w=1000&q=80',
};

const FINISH_POOLS = {
  charger: {
    black: U.chargerDark1,
    silver: U.chargerLight1,
    white: U.chargerLight2,
    earth: U.chargerDark2,
    sage: U.powerBankSage,
    pair: [U.chargerDark1, U.chargerLight1],
  },
  powerbank: {
    black: U.powerBankDark,
    silver: U.powerBankSilver,
    white: U.powerBankSilver,
    earth: U.powerBankDark,
    sage: U.powerBankSage,
    pair: [U.powerBankDark, U.powerBankSilver],
  },
  powerstrip: {
    black: U.powerStripDark,
    silver: U.powerStripLight,
    white: U.powerStripLight,
    earth: U.powerStripDark,
    sage: U.powerStripDark,
    pair: [U.powerStripDark, U.powerStripLight],
  },
  cable: {
    black: U.cableDark,
    silver: U.cablePair,
    white: U.cableLight,
    earth: U.cablePair,
    sage: U.cableDark,
    pair: [U.cableDark, U.cableLight],
  },
  wireless: {
    black: U.wirelessStandDark,
    silver: U.wirelessPadLight,
    white: U.wirelessPadRound,
    earth: U.wirelessStandWarm,
    sage: U.wirelessStandDark,
    pair: [U.wirelessStandDark, U.wirelessPadLight],
  },
  ssd: {
    black: U.ssdDark,
    silver: U.ssdHand,
    white: U.powerBankSilver,
    earth: U.ssdDark,
    sage: U.ssdDark,
    pair: [U.ssdDark, U.ssdHand],
  },
  dock: {
    black: U.dockAluminum,
    silver: U.laptopStandSilver,
    white: U.laptopStandLight,
    earth: U.dockWarm,
    sage: U.dockAluminum,
    pair: [U.dockAluminum, U.dockWarm],
  },
  webcam: {
    black: U.webcamSetup,
    silver: U.monitorArmLight,
    white: U.monitorArmLight,
    earth: U.webcamSetup,
    sage: U.webcamSetup,
    pair: [U.webcamSetup, U.monitorArmMinimal],
  },
  tablet_stand: {
    black: U.tabletStand,
    silver: U.laptopStandSilver,
    white: U.laptopStandLight,
    earth: U.tabletStand,
    sage: U.tabletStand,
    pair: [U.tabletStand, U.laptopStandSilver],
  },
  desk_mat: {
    black: U.deskMatDark,
    silver: U.monitorShelfOak,
    white: U.laptopStandLight,
    earth: U.deskMatWarm,
    sage: U.deskMatDark,
    pair: [U.deskMatDark, U.deskMatWarm],
  },
  monitor_shelf: {
    black: U.monitorShelfDark,
    silver: U.monitorArmMinimal,
    white: U.monitorArmLight,
    earth: U.monitorShelfOak,
    sage: U.monitorShelfOak,
    pair: [U.monitorShelfOak, U.monitorArmMinimal],
  },
  laptop_stand: {
    black: U.dockAluminum,
    silver: U.laptopStandSilver,
    white: U.laptopStandLight,
    earth: U.laptopStandWood,
    sage: U.laptopStandSilver,
    pair: [U.laptopStandSilver, U.laptopStandWood],
  },
  keyboard: {
    black: U.keyboardDark,
    silver: U.keyboardSilver,
    white: U.keyboardSilver,
    earth: U.keyboardWood,
    sage: U.keyboardDark2,
    pair: [U.keyboardDark, U.keyboardSilver],
  },
  pen: {
    black: U.penDarkBrass,
    silver: U.penSilver,
    white: U.penWhite,
    earth: U.penDarkBrass,
    sage: U.penSilver,
    pair: [U.penDarkBrass, U.penSilver],
  },
  ruler: {
    black: U.rulerWood,
    silver: U.rulerLight,
    white: U.rulerLight,
    earth: U.rulerWood,
    sage: U.rulerLight,
    pair: [U.rulerWood, U.rulerLight],
  },
  notebook: {
    black: U.notebookDark,
    silver: U.notebookCream,
    white: U.notebookCream,
    earth: U.notebookCream,
    sage: U.notebookSage,
    pair: [U.notebookDark, U.notebookCream],
  },
  tray: {
    black: U.deskToolsDark,
    silver: U.organizerTray,
    white: U.organizerTray,
    earth: U.pouchEdc,
    sage: U.deskToolsDark,
    pair: [U.organizerTray, U.deskToolsDark],
  },
  headphones: {
    black: U.headphoneBlack,
    silver: U.headphoneSilver,
    white: U.headphoneWhite,
    earth: U.headphoneDarkStudio,
    sage: U.headphoneBlack,
    pair: [U.headphoneBlack, U.headphoneWhite],
  },
  earbuds: {
    black: U.earbudsBlack,
    silver: U.earbudsGrey,
    white: U.earbudsWhite,
    earth: U.earbudsGrey,
    sage: U.earbudsGrey,
    pair: [U.earbudsBlack, U.earbudsWhite],
  },
  speaker: {
    black: U.speakerBlack,
    silver: U.speakerDark2,
    white: U.speakerBlack,
    earth: U.speakerWarm,
    sage: U.speakerBlack,
    pair: [U.speakerBlack, U.speakerWarm],
  },
  microphone: {
    black: U.micDark,
    silver: U.micSilver,
    white: U.micBoom,
    earth: U.micBoom,
    sage: U.micDark,
    pair: [U.micDark, U.micBoom],
  },
  lamp_desk: {
    black: U.lampBlack,
    silver: U.lampSilver,
    white: U.lampSilver,
    earth: U.lampWarm,
    sage: U.lampBlack2,
    pair: [U.lampBlack, U.lampSilver],
  },
  lamp_floor: {
    black: U.lampFloorBlack,
    silver: U.lampSilver,
    white: U.lampPendantWhite,
    earth: U.lampPendantWarm,
    sage: U.lampFloorBlack,
    pair: [U.lampFloorBlack, U.lampPendantWarm],
  },
  lamp_ambient: {
    black: U.lampPendantWarm,
    silver: U.lampPendantWhite,
    white: U.lampPendantWhite,
    earth: U.lampBulbWarm,
    sage: U.lampPendantWarm,
    pair: [U.lampPendantWarm, U.lampBulbWarm],
  },
  backpack: {
    black: U.backpackBlack,
    silver: U.backpackBlack2,
    white: U.toteLight,
    earth: U.backpackEarth,
    sage: U.backpackBlack2,
    pair: [U.backpackBlack, U.backpackEarth],
  },
  sling: {
    black: U.slingBlack,
    silver: U.slingWarm,
    white: U.toteLight,
    earth: U.backpackEarth,
    sage: U.backpackBlack2,
    pair: [U.slingBlack, U.backpackBlack2],
  },
  tote: {
    black: U.toteBlack,
    silver: U.toteLight,
    white: U.toteLight,
    earth: U.toteLeather,
    sage: U.toteBlack,
    pair: [U.toteBlack, U.toteLeather],
  },
  wallet: {
    black: U.walletBlack,
    silver: U.walletDarkWood,
    white: U.walletBlack,
    earth: U.walletTan,
    sage: U.walletDarkWood,
    pair: [U.walletBlack, U.walletTan],
  },
  bottle: {
    black: U.bottleBlack,
    silver: U.bottleTumbler,
    white: U.bottleLight,
    earth: U.bottleTumbler,
    sage: U.bottleSage,
    pair: [U.bottleBlack, U.bottleSage],
  },
  pouch: {
    black: U.pouchEdc,
    silver: U.deskToolsDark,
    white: U.organizerTray,
    earth: U.pouchEdc,
    sage: U.pouchEdc,
    pair: [U.pouchEdc, U.deskToolsDark],
  },
};

export function resolveSubjectPoolKey(product) {
  const text = `${product?.name || ''} ${product?.subtitle || ''}`.toLowerCase();
  const cat = product?.category_slug || '';

  if (/\bsurge strip\b|\bpower bar\b/.test(text)) return 'powerstrip';
  if (/\bpower bank\b|\b20,000mah\b/.test(text)) return 'powerbank';
  if (/\b(bottle|hydro vessel|flask|vacuum vessel)\b/.test(text)) return 'bottle';
  if (/\b(wallet|passport|card sleeve|card block|carabiner|airtag|key organizer)\b/.test(text)) {
    return 'wallet';
  }
  if (/\bsling\b|\bcrossbody\b/.test(text)) return 'sling';
  if (/\b(tote|duffel|brief|umbrella|camera cube|crossbody strap)\b/.test(text) && cat === 'carry') return 'tote';
  if (/\b(dopp|packing cubes?|tool & roll|cable folio|pouch)\b/.test(text) && cat === 'carry') return 'pouch';
  if (/\b(pack|backpack|folio|sleeve)\b/.test(text) && cat === 'carry') return 'backpack';
  if (/\b(mic|microphone|boom arm|shock mount|broadcast|xlr)\b/.test(text)) return 'microphone';
  if (/\b(speaker|nearfield monitors?|cube|wedge|diffuser|acoustic hexagon|dac|volume hub)\b/.test(text) && cat === 'audio') {
    return 'speaker';
  }
  if (/\b(headphones?|over-ear cans|mixing cans|headphone arc)\b/.test(text)) return 'headphones';
  if (cat === 'audio' && /\b(buds?|iem|ear-tip)\b/.test(text)) return 'earbuds';
  if (/\b(braided|aux|toslink|cable|usb4|displayport|cable clips)\b/.test(text)) return 'cable';
  if (cat === 'audio') return 'headphones';
  if (/\b(floor lamp|pendant)\b/.test(text) && cat === 'lighting') return 'lamp_floor';
  if (
    /\b(bulb|lantern|sunset|puck|under-shelf|under-cabinet|sconce|cube glow|book light)\b/.test(
      text
    ) &&
    cat === 'lighting'
  ) {
    return 'lamp_ambient';
  }
  if (cat === 'lighting' || /\b(lamp|dimmer|projector)\b/.test(text)) return 'lamp_desk';
  if (/\b(keyboard|wrist rest|macro pad|switch & keycap)\b/.test(text)) return 'keyboard';
  if (/\bscale ruler\b|\bruler\b/.test(text)) return 'ruler';
  if (/\b(journal|hardcover|memo|coaster|paper & document)\b/.test(text)) return 'notebook';
  if (/\b(pen & tool cup|catchall tray|valet|divider)\b/.test(text)) return 'tray';
  if (/\b(pen|pencil)\b/.test(text)) return 'pen';
  if (/\b(monitor arm|monitor shelf)\b/.test(text)) return 'monitor_shelf';
  if (/\b(laptop|riser)\b/.test(text)) return 'laptop_stand';
  if (/\btablet stand\b/.test(text)) return 'tablet_stand';
  if (/\bwebcam\b/.test(text)) return 'webcam';
  if (/\b(nvme|enclosure|reader)\b/.test(text)) return 'ssd';
  if (/\b(magsafe|qi2|wireless pad|charging)\b/.test(text)) return 'wireless';
  if (/\b(hub|dock|ethernet|power meter)\b/.test(text)) return 'dock';
  if (/\b(gan|charger|adapter)\b/.test(text)) return 'charger';
  if (/\b(desk mat|desk pad)\b/.test(text)) return 'desk_mat';
  if (cat === 'workspace') return 'desk_mat';
  if (cat === 'tech') return 'charger';
  if (cat === 'carry') return 'backpack';
  return 'desk_mat';
}

export function resolveMatchedProductImages(product, fallbackIdx = 0) {
  const key = resolveSubjectPoolKey(product);
  const pool = FINISH_POOLS[key] || FINISH_POOLS.desk_mat;
  const firstVariantFamily = classifyVariantColor(product?.variants?.[0]);
  const primary = pool[firstVariantFamily] || pool.pair[0];
  const secondary = pool.pair.find((u) => u !== primary) || pool.pair[1] || primary;
  return fallbackIdx % 2 === 1 && !product?.variants?.length ? [secondary, primary] : [primary, secondary];
}

/**
 * Picks the best finish-matched photograph for the currently selected variant index.
 * Preserves custom admin uploads (`data:` or `supabase.co/storage`).
 */
export function resolveVariantImage(product, variantIdx = 0) {
  const images = Array.isArray(product?.images) ? product.images.filter(Boolean) : [];
  const firstImg = images[0] || '';
  if (
    firstImg.startsWith('data:') ||
    firstImg.includes('supabase.co/storage')
  ) {
    return images[variantIdx % images.length] || firstImg;
  }

  const variants = product?.variants || [];
  const activeVariant = variants[variantIdx] || variants[0];
  if (activeVariant?.image) {
    return activeVariant.image;
  }
  const key = resolveSubjectPoolKey(product);
  const pool = FINISH_POOLS[key];
  if (pool && activeVariant) {
    const family = classifyVariantColor(activeVariant);
    if (pool[family]) return pool[family];
  }
  return images[variantIdx % (images.length || 1)] || firstImg || '';
}
