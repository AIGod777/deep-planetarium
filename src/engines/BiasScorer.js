// ClearView — Bias Scoring Engine
// Multi-axis political and ideological bias scoring, fully client-side

import { tokenize, sentimentScore, removeStopWords } from '../utils/text.js';

// === Bias Lexicons ===
const LEFT_INDICATORS = new Set([
  'progressive','inclusivity','diversity','equity','systemic','structural',
  'marginalized','oppressed','patriarchy','intersectional','privilege',
  'social justice','climate crisis','wealth inequality','universal healthcare',
  'gun control','reproductive rights','defund','reparations','collective',
  'regulation','undocumented','workers rights','living wage','affordable',
  'public option','single payer','green new deal','stakeholder','community',
  'grassroots','solidarity','sustainable','renewable','organic','holistic',
  'empowerment','accessibility','representation','allyship','safe space',
]);

const RIGHT_INDICATORS = new Set([
  'traditional','conservative','liberty','constitution','deregulation',
  'free market','small government','individual responsibility','law and order',
  'family values','second amendment','pro-life','border security','illegal alien',
  'tax cuts','fiscal responsibility','national sovereignty','meritocracy',
  'bootstrap','self-reliance','limited government','strong military','patriot',
  'personal freedom','private sector','capitalism','free enterprise',
  'religious freedom','heritage','founding fathers','originalist','strict',
  'tough on crime','drill','energy independence','taxpayer','hardworking',
]);

const AUTHORITARIAN_INDICATORS = new Set([
  'mandatory','compulsory','enforce','ban','prohibit','require','crackdown',
  'zero tolerance','punish','surveillance','control','restrict','censor',
  'obey','comply','authority','order','discipline','mandate','regulation',
  'force','detain','imprison','sanction','penalty','fine','shutdown',
]);

const LIBERTARIAN_INDICATORS = new Set([
  'voluntary','freedom','choice','consent','decentralize','deregulate',
  'individual','personal','private','autonomy','self-governance','opt-out',
  'market','competition','innovation','entrepreneurial','open','transparent',
  'rights','privacy','civil liberties','due process','constitution',
]);

const SENSATIONALIST_INDICATORS = new Set([
  'breaking','explosive','bombshell','shocking','stunning','jaw-dropping',
  'unprecedented','unbelievable','incredible','massive','huge','enormous',
  'game-changing','groundbreaking','earth-shattering','mind-blowing',
  'devastating','catastrophic','alarming','terrifying','outrageous',
  'scandalous','controversial','heated','fiery','dramatic','chaotic',
  'exclusive','urgent','critical','emergency','just in','developing',
]);

// === Source Bias Database (abridged — key outlets) ===
const SOURCE_BIAS = {
  // Far Left
  'jacobin': { lr: -3, label: 'Far Left' },
  'motherjones': { lr: -3, label: 'Far Left' },
  'currentaffairs': { lr: -3, label: 'Far Left' },
  'theintercept': { lr: -2.5, label: 'Left' },
  'democracynow': { lr: -3, label: 'Far Left' },
  
  // Left
  'msnbc': { lr: -2, label: 'Left' },
  'cnn': { lr: -1.5, label: 'Left-Center' },
  'nytimes': { lr: -1, label: 'Left-Center' },
  'washingtonpost': { lr: -1, label: 'Left-Center' },
  'theguardian': { lr: -1.5, label: 'Left-Center' },
  'huffpost': { lr: -2, label: 'Left' },
  'vox': { lr: -1.5, label: 'Left' },
  'slate': { lr: -1.5, label: 'Left' },
  'buzzfeednews': { lr: -1.5, label: 'Left' },
  'thedailybeast': { lr: -2, label: 'Left' },
  
  // Center
  'reuters': { lr: 0, label: 'Center' },
  'apnews': { lr: 0, label: 'Center' },
  'bbc': { lr: -0.5, label: 'Center' },
  'pbs': { lr: -0.5, label: 'Center' },
  'npr': { lr: -0.5, label: 'Center' },
  'thehill': { lr: 0, label: 'Center' },
  'usatoday': { lr: 0, label: 'Center' },
  'csmonitor': { lr: 0, label: 'Center' },
  
  // Right
  'foxnews': { lr: 2, label: 'Right' },
  'nypost': { lr: 1.5, label: 'Right-Center' },
  'wsj.editorial': { lr: 1.5, label: 'Right-Center' },
  'nationalreview': { lr: 2, label: 'Right' },
  'dailywire': { lr: 2.5, label: 'Right' },
  'thefederalist': { lr: 2.5, label: 'Right' },
  'washingtonexaminer': { lr: 1.5, label: 'Right-Center' },
  'townhall': { lr: 2, label: 'Right' },
  'freebeacon': { lr: 2, label: 'Right' },
  
  // Far Right
  'breitbart': { lr: 3, label: 'Far Right' },
  'oann': { lr: 3, label: 'Far Right' },
  'newsmax': { lr: 2.5, label: 'Far Right' },
  'infowars': { lr: 3, label: 'Far Right' },
  'thegatewaypundit': { lr: 3, label: 'Far Right' },
  'epochtimes': { lr: 2.5, label: 'Far Right' },
};

// === Main Bias Scoring Function ===
export function scoreBias(text, options = {}) {
  const results = {
    leftRight: 0,       // -3 (far left) to +3 (far right)
    authLib: 0,          // -3 (libertarian) to +3 (authoritarian)
    sensationalism: 0,   // 0-100
    framing: 'neutral',  // positive, negative, neutral
    overallBias: 0,      // 0-100 (0 = balanced, 100 = extreme)
    axes: {},
    indicators: [],
    label: '',
    explanation: '',
  };
  
  if (!text || text.trim().length < 10) return results;
  
  const tokens = new Set(tokenize(text));
  const lower = text.toLowerCase();
  
  // === Left-Right scoring ===
  let leftScore = 0, rightScore = 0;
  const leftMatches = [], rightMatches = [];
  
  LEFT_INDICATORS.forEach(term => {
    if (lower.includes(term)) {
      leftScore++;
      leftMatches.push(term);
    }
  });
  
  RIGHT_INDICATORS.forEach(term => {
    if (lower.includes(term)) {
      rightScore++;
      rightMatches.push(term);
    }
  });
  
  const totalLR = leftScore + rightScore;
  if (totalLR > 0) {
    results.leftRight = ((rightScore - leftScore) / totalLR) * 3;
  }
  
  // === Authoritarian-Libertarian scoring ===
  let authScore = 0, libScore = 0;
  
  AUTHORITARIAN_INDICATORS.forEach(term => {
    if (lower.includes(term)) authScore++;
  });
  
  LIBERTARIAN_INDICATORS.forEach(term => {
    if (lower.includes(term)) libScore++;
  });
  
  const totalAL = authScore + libScore;
  if (totalAL > 0) {
    results.authLib = ((authScore - libScore) / totalAL) * 3;
  }
  
  // === Sensationalism scoring ===
  let sensScore = 0;
  SENSATIONALIST_INDICATORS.forEach(term => {
    if (lower.includes(term)) sensScore++;
  });
  results.sensationalism = Math.min(100, sensScore * 12);
  
  // === Framing analysis ===
  const sentiment = sentimentScore(text);
  if (sentiment.score > 0.3) results.framing = 'positive';
  else if (sentiment.score < -0.3) results.framing = 'negative';
  else results.framing = 'neutral';
  
  // === Overall bias calculation ===
  const lrBias = Math.abs(results.leftRight) / 3 * 100;
  const alBias = Math.abs(results.authLib) / 3 * 100;
  results.overallBias = Math.min(100, Math.round((lrBias * 0.4 + alBias * 0.2 + results.sensationalism * 0.4)));
  
  // === Generate label ===
  let lrLabel;
  const lr = results.leftRight;
  if (lr <= -2) lrLabel = 'Far Left';
  else if (lr <= -1) lrLabel = 'Left';
  else if (lr <= -0.3) lrLabel = 'Left-Center';
  else if (lr < 0.3) lrLabel = 'Center';
  else if (lr < 1) lrLabel = 'Right-Center';
  else if (lr < 2) lrLabel = 'Right';
  else lrLabel = 'Far Right';
  results.label = lrLabel;
  
  // === Axes for radar chart ===
  results.axes = {
    'Left-Right': results.leftRight,
    'Auth-Lib': results.authLib,
    'Sensationalism': results.sensationalism / 100 * 3,
    'Emotional': Math.abs(sentiment.score) * 3,
    'Framing': sentiment.score * 3,
  };
  
  // === Indicators for detail view ===
  if (leftMatches.length > 0) {
    results.indicators.push({ type: 'left', label: 'Left-leaning indicators', terms: leftMatches });
  }
  if (rightMatches.length > 0) {
    results.indicators.push({ type: 'right', label: 'Right-leaning indicators', terms: rightMatches });
  }
  
  // === Explanation ===
  const parts = [];
  if (results.overallBias < 20) {
    parts.push('This content appears relatively balanced with minimal detectable bias.');
  } else {
    parts.push(`This content leans ${lrLabel.toLowerCase()} on the political spectrum.`);
    if (results.sensationalism > 40) {
      parts.push(`Sensationalist language detected (${results.sensationalism}% score).`);
    }
    if (results.framing !== 'neutral') {
      parts.push(`Content uses ${results.framing} framing.`);
    }
  }
  results.explanation = parts.join(' ');
  
  return results;
}

// Get known source bias
export function getSourceBias(sourceName) {
  const normalized = sourceName.toLowerCase().replace(/[\s._-]+/g, '').replace(/\.com$/, '');
  return SOURCE_BIAS[normalized] || null;
}

export function getSourceBiasDatabase() {
  return { ...SOURCE_BIAS };
}
