export const EXPRESSIONS = {
  neutral: {
    mouth: 'M72 126 Q90 134 108 126',
    browL: 'M55 70 Q67 64 75 68',
    browR: 'M105 68 Q113 64 125 70',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeShape: 'normal',
    showHand: false,
    headTilt: 0,
  },
  listening: {
    mouth: 'M84 130 Q90 134 96 130 Q90 126 84 130',
    browL: 'M55 64 Q67 60 75 64',
    browR: 'M105 60 Q113 54 125 60',
    cheekOpacity: 0.1,
    tearOpacity: 0,
    eyeShape: 'normal',
    showHand: false,
    headTilt: 6,
  },
  thinking: {
    mouth: 'M76 128 Q90 128 104 128',
    browL: 'M55 64 Q67 60 75 64',
    browR: 'M105 74 Q113 70 125 74',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeShape: 'lookUpRight',
    showHand: true,
    headTilt: -5,
  },
  hesitation: {
    // squiggly mouth
    mouth: 'M74 130 Q80 125 86 130 T98 130 T110 130',
    browL: 'M55 64 Q67 58 75 68',
    browR: 'M105 68 Q113 58 125 64',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeShape: 'normal',
    showHand: false,
    headTilt: 0,
  },
  love: {
    mouth: 'M70 122 Q90 136 110 122',
    browL: 'M55 68 Q67 62 75 66',
    browR: 'M105 66 Q113 62 125 68',
    cheekOpacity: 0.8,
    tearOpacity: 0,
    eyeShape: 'normal', // Maybe hearts? Let's stick to normal eyes with big blush as in image 3
    showHand: false,
    headTilt: 5,
  },
  excited: {
    mouth: 'M68 120 Q90 150 112 120',
    browL: 'M52 62 Q64 54 74 58',
    browR: 'M106 58 Q116 54 128 62',
    cheekOpacity: 0.5,
    tearOpacity: 0,
    eyeShape: 'stars', // We will render star eyes in Avatar components
    showHand: false,
    headTilt: 0,
  },
  confused: {
    mouth: 'M76 132 Q90 128 104 132',
    browL: 'M55 76 Q67 68 75 64',
    browR: 'M105 64 Q113 68 125 76',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeShape: 'lookLeft',
    showHand: false,
    headTilt: -8,
  },
  happy: {
    mouth: 'M68 120 Q90 142 112 120',
    browL: 'M55 68 Q67 62 75 66',
    browR: 'M105 66 Q113 62 125 68',
    cheekOpacity: 0.6,
    tearOpacity: 0,
    eyeShape: 'closedHappy', // Curving up closed eyes
    showHand: false,
    headTilt: 0,
  },
  sad: {
    mouth: 'M72 134 Q90 126 108 134',
    browL: 'M55 64 Q67 72 75 74',
    browR: 'M105 74 Q113 72 125 64',
    cheekOpacity: 0,
    tearOpacity: 1, // Tears from the base avatar
    eyeShape: 'normal',
    showHand: false,
    headTilt: 8,
  },
  sleepy: {
    mouth: 'M80 130 Q90 130 100 130',
    browL: 'M55 70 Q67 68 75 70',
    browR: 'M105 70 Q113 68 125 70',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeShape: 'closedSleepy', // Curving down closed eyes
    showHand: false,
    headTilt: 15,
  },
  angry: {
    mouth: 'M74 134 Q90 126 106 134',
    browL: 'M58 72 Q67 62 76 68',
    browR: 'M104 68 Q113 62 122 72',
    cheekOpacity: 0,
    tearOpacity: 0,
    eyeShape: 'normal',
    showHand: false,
    headTilt: -5,
  },
}

export function getExpression(name) {
  return EXPRESSIONS[name] ?? EXPRESSIONS.neutral
}

export const OVERLAY_MAP = {
  thinking: 'thought',
  love: 'hearts',
  excited: 'sparkles',
  sad: 'tears',
  confused: 'question',
  hesitation: 'sweat',
  shy: 'sweat',
  happy: 'happyLines',
  sleepy: 'sleeping',
  warning: 'warning',
  prescription_mode: 'prescription',
  listening: 'soundwaves',
}

export function getOverlayType(emotion) {
  return OVERLAY_MAP[emotion] || null
}
