// ClearView — Text Processing Utilities
// All processing runs locally — no external calls

const STOP_WORDS = new Set([
  'a','an','the','and','or','but','in','on','at','to','for','of','with','by',
  'from','is','are','was','were','be','been','being','have','has','had',
  'do','does','did','will','would','could','should','may','might','shall',
  'can','need','dare','ought','used','it','its','this','that','these','those',
  'i','me','my','myself','we','our','ours','ourselves','you','your','yours',
  'he','him','his','she','her','hers','they','them','their','theirs',
  'what','which','who','whom','when','where','why','how',
  'not','no','nor','so','if','then','than','too','very','just',
  'about','above','after','again','all','also','am','any','because','before',
  'between','both','each','few','further','get','got','here','into',
  'more','most','much','must','off','once','only','other','out','over',
  'own','same','some','still','such','take','through','under','until','up',
]);

export function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s'-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1);
}

export function removeStopWords(tokens) {
  return tokens.filter(t => !STOP_WORDS.has(t));
}

export function extractKeywords(text, topN = 15) {
  const tokens = removeStopWords(tokenize(text));
  const freq = {};
  tokens.forEach(t => { freq[t] = (freq[t] || 0) + 1; });
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([word, count]) => ({ word, count }));
}

export function sentimentScore(text) {
  // Simple lexicon-based sentiment analysis
  const positive = new Set([
    'good','great','excellent','amazing','wonderful','fantastic','love','best',
    'happy','beautiful','brilliant','outstanding','perfect','incredible','awesome',
    'success','win','victory','progress','hope','positive','strong','benefit',
    'improve','growth','opportunity','innovative','impressive','remarkable','superb',
    'achieve','accomplish','celebrate','prosper','thrive','empower','inspire',
    'freedom','peace','unity','truth','justice','fair','honest','trust',
    'breakthrough','revolutionary','extraordinary','exceptional','magnificent',
  ]);
  
  const negative = new Set([
    'bad','terrible','awful','horrible','worst','hate','ugly','disgusting',
    'pathetic','disaster','failure','crisis','threat','danger','fear','attack',
    'destroy','kill','death','war','evil','corrupt','criminal','radical',
    'extreme','violent','dangerous','catastrophe','collapse','doom','horrific',
    'devastating','outrageous','shameful','scandalous','betrayal','conspiracy',
    'invasion','weapon','terrorist','propaganda','tyranny','oppression','regime',
    'alarming','disturbing','shocking','threatening','sinister','toxic','plague',
  ]);
  
  const intensifiers = new Set([
    'very','extremely','incredibly','absolutely','totally','completely','utterly',
    'highly','deeply','truly','really','seriously','desperately','critically',
  ]);
  
  const negators = new Set([
    'not','never','no','neither','nor','hardly','barely','scarcely','rarely',
    "don't","doesn't","didn't","won't","wouldn't","couldn't","shouldn't",
    "isn't","aren't","wasn't","weren't","haven't","hasn't","hadn't",
  ]);
  
  const tokens = tokenize(text);
  let score = 0;
  let posCount = 0;
  let negCount = 0;
  
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const prevToken = i > 0 ? tokens[i - 1] : '';
    const isNegated = negators.has(prevToken);
    const isIntensified = intensifiers.has(prevToken) ? 1.5 : 1;
    
    if (positive.has(token)) {
      if (isNegated) { score -= isIntensified; negCount++; }
      else { score += isIntensified; posCount++; }
    } else if (negative.has(token)) {
      if (isNegated) { score += isIntensified * 0.5; posCount++; }
      else { score -= isIntensified; negCount++; }
    }
  }
  
  const total = posCount + negCount;
  const normalized = total > 0 ? score / total : 0;
  
  return {
    score: Math.max(-1, Math.min(1, normalized)),
    positive: posCount,
    negative: negCount,
    label: normalized > 0.2 ? 'positive' : normalized < -0.2 ? 'negative' : 'neutral',
  };
}

export function readabilityScore(text) {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const words = tokenize(text);
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  
  if (sentences.length === 0 || words.length === 0) return { score: 0, grade: 'N/A' };
  
  // Flesch-Kincaid
  const fk = 206.835 - 1.015 * (words.length / sentences.length) - 84.6 * (syllables / words.length);
  const clamped = Math.max(0, Math.min(100, fk));
  
  let grade;
  if (clamped >= 90) grade = 'Very Easy';
  else if (clamped >= 70) grade = 'Easy';
  else if (clamped >= 50) grade = 'Moderate';
  else if (clamped >= 30) grade = 'Difficult';
  else grade = 'Very Difficult';
  
  return { score: Math.round(clamped), grade };
}

function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

export function wordCount(text) {
  return text.split(/\s+/).filter(w => w.length > 0).length;
}

export function truncate(text, maxLen = 100) {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
}

export function highlightText(text, spans) {
  // spans: [{start, end, type, label}]
  if (!spans || spans.length === 0) return escapeHtml(text);
  
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  let result = '';
  let lastIndex = 0;
  
  sorted.forEach(span => {
    if (span.start > lastIndex) {
      result += escapeHtml(text.slice(lastIndex, span.start));
    }
    const cls = `highlight highlight-${span.type.replace(/\s+/g, '-').toLowerCase()}`;
    result += `<span class="${cls}" data-tooltip="${escapeHtml(span.label)}">${escapeHtml(text.slice(span.start, span.end))}</span>`;
    lastIndex = span.end;
  });
  
  if (lastIndex < text.length) {
    result += escapeHtml(text.slice(lastIndex));
  }
  
  return result;
}

export function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return text.replace(/[&<>"']/g, c => map[c]);
}
