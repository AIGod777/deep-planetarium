// ClearView — Echo Chamber Detection Engine
// Analyzes content diversity and recommends counter-perspectives

import { tokenize, removeStopWords, extractKeywords } from '../utils/text.js';
import { scoreBias } from './BiasScorer.js';

// === Topic Categories ===
const TOPIC_CATEGORIES = {
  politics: ['election','vote','president','congress','senate','democrat','republican','policy','legislation','government','bill','law','party','campaign','political'],
  economy: ['economy','market','stock','inflation','gdp','unemployment','recession','trade','tariff','tax','jobs','wage','business','economic','growth','deficit'],
  technology: ['ai','algorithm','data','privacy','tech','software','crypto','blockchain','app','internet','cybersecurity','digital','startup','silicon'],
  health: ['health','covid','vaccine','pandemic','hospital','doctor','medical','disease','drug','pharma','mental','treatment','care','patient'],
  climate: ['climate','environment','carbon','emission','renewable','fossil','energy','green','pollution','sustainability','warming','temperature','weather'],
  social: ['race','gender','immigration','equality','rights','justice','discrimination','diversity','protest','movement','community','inequality','identity'],
  foreign: ['war','military','nato','china','russia','ukraine','iran','israel','palestine','middle east','sanctions','diplomacy','nuclear','invasion'],
  media: ['media','journalism','news','press','censorship','misinformation','propaganda','fake news','social media','platform','content','algorithm'],
};

// === Diversity Scoring ===
export function analyzeEchoChamber(analyses) {
  const result = {
    diversityScore: 0, // 0-100 (higher = more diverse)
    topicDistribution: {},
    biasDistribution: { left: 0, center: 0, right: 0 },
    sourceDiversity: 0,
    topicConcentration: 0,
    missingPerspectives: [],
    recommendations: [],
    bubbleSize: 'unknown',
    summary: '',
  };
  
  if (!analyses || analyses.length === 0) {
    result.summary = 'No analyses yet. Start analyzing content to see your echo chamber profile.';
    return result;
  }
  
  // === Topic distribution ===
  const topicCounts = {};
  const biasAccumulator = [];
  const sourcesSeen = new Set();
  
  analyses.forEach(analysis => {
    // Count topics
    const text = analysis.text || analysis.content || '';
    const topics = detectTopics(text);
    topics.forEach(topic => {
      topicCounts[topic] = (topicCounts[topic] || 0) + 1;
    });
    
    // Accumulate bias
    if (analysis.bias) {
      biasAccumulator.push(analysis.bias.leftRight || 0);
    }
    
    // Track sources
    if (analysis.platform) sourcesSeen.add(analysis.platform);
    if (analysis.source) sourcesSeen.add(analysis.source);
  });
  
  // Normalize topic distribution
  const totalTopics = Object.values(topicCounts).reduce((a, b) => a + b, 0) || 1;
  Object.keys(TOPIC_CATEGORIES).forEach(cat => {
    result.topicDistribution[cat] = Math.round(((topicCounts[cat] || 0) / totalTopics) * 100);
  });
  
  // === Bias distribution ===
  if (biasAccumulator.length > 0) {
    const avgBias = biasAccumulator.reduce((a, b) => a + b, 0) / biasAccumulator.length;
    
    biasAccumulator.forEach(b => {
      if (b < -0.5) result.biasDistribution.left++;
      else if (b > 0.5) result.biasDistribution.right++;
      else result.biasDistribution.center++;
    });
    
    // Scale to percentages
    const biasTotal = biasAccumulator.length;
    result.biasDistribution.left = Math.round((result.biasDistribution.left / biasTotal) * 100);
    result.biasDistribution.center = Math.round((result.biasDistribution.center / biasTotal) * 100);
    result.biasDistribution.right = Math.round((result.biasDistribution.right / biasTotal) * 100);
  }
  
  // === Source diversity ===
  result.sourceDiversity = Math.min(100, sourcesSeen.size * 15);
  
  // === Topic concentration (entropy-based) ===
  const topicValues = Object.values(result.topicDistribution).filter(v => v > 0);
  if (topicValues.length > 0) {
    const entropy = topicValues.reduce((sum, p) => {
      const prob = p / 100;
      return sum + (prob > 0 ? -prob * Math.log2(prob) : 0);
    }, 0);
    const maxEntropy = Math.log2(Object.keys(TOPIC_CATEGORIES).length);
    result.topicConcentration = Math.round((1 - entropy / maxEntropy) * 100);
  }
  
  // === Overall diversity score ===
  const biasSpread = Math.min(100,
    (result.biasDistribution.left > 10 ? 25 : 0) +
    (result.biasDistribution.center > 10 ? 25 : 0) +
    (result.biasDistribution.right > 10 ? 25 : 0) +
    (result.biasDistribution.left > 5 && result.biasDistribution.right > 5 ? 25 : 0)
  );
  
  result.diversityScore = Math.round(
    (100 - result.topicConcentration) * 0.3 +
    biasSpread * 0.4 +
    result.sourceDiversity * 0.3
  );
  
  // === Missing perspectives ===
  const coveredTopics = new Set(Object.entries(topicCounts).filter(([, c]) => c > 0).map(([t]) => t));
  const allTopics = new Set(Object.keys(TOPIC_CATEGORIES));
  allTopics.forEach(topic => {
    if (!coveredTopics.has(topic)) {
      result.missingPerspectives.push({
        topic,
        suggestion: `You haven't explored ${topic} content. Consider reading diverse perspectives on this topic.`,
      });
    }
  });
  
  // Bias blind spots
  if (result.biasDistribution.left < 5 && result.biasDistribution.right > 30) {
    result.missingPerspectives.push({
      topic: 'Left-leaning perspectives',
      suggestion: 'Your content diet is heavily right-leaning. Consider reading center-left sources like NPR, PBS, or Reuters for balance.',
    });
  }
  if (result.biasDistribution.right < 5 && result.biasDistribution.left > 30) {
    result.missingPerspectives.push({
      topic: 'Right-leaning perspectives',
      suggestion: 'Your content diet is heavily left-leaning. Consider reading center-right sources like WSJ, The Economist, or Reuters for balance.',
    });
  }
  
  // === Recommendations ===
  result.recommendations = generateRecommendations(result);
  
  // === Bubble size label ===
  if (result.diversityScore >= 75) result.bubbleSize = 'Open';
  else if (result.diversityScore >= 50) result.bubbleSize = 'Moderate';
  else if (result.diversityScore >= 25) result.bubbleSize = 'Narrow';
  else result.bubbleSize = 'Echo Chamber';
  
  // === Summary ===
  result.summary = `Your content diversity score is ${result.diversityScore}/100 (${result.bubbleSize}). ` +
    `You're consuming content from ${sourcesSeen.size} source(s) across ${coveredTopics.size}/${allTopics.size} topic areas. ` +
    `${result.missingPerspectives.length > 0 ? `There are ${result.missingPerspectives.length} perspective blind spots.` : 'Good topic coverage!'}`;
  
  return result;
}

function detectTopics(text) {
  const lower = text.toLowerCase();
  const detected = [];
  
  Object.entries(TOPIC_CATEGORIES).forEach(([category, keywords]) => {
    const matches = keywords.filter(kw => lower.includes(kw));
    if (matches.length >= 2) {
      detected.push(category);
    }
  });
  
  return detected;
}

function generateRecommendations(echoResult) {
  const recs = [];
  
  // Source diversity recommendations
  const reliableSources = [
    { name: 'Reuters', url: 'reuters.com', bias: 'Center' },
    { name: 'Associated Press', url: 'apnews.com', bias: 'Center' },
    { name: 'BBC News', url: 'bbc.com', bias: 'Center' },
    { name: 'PBS NewsHour', url: 'pbs.org', bias: 'Center' },
    { name: 'The Economist', url: 'economist.com', bias: 'Center' },
    { name: 'NPR', url: 'npr.org', bias: 'Left-Center' },
    { name: 'Wall Street Journal', url: 'wsj.com', bias: 'Right-Center' },
    { name: 'Christian Science Monitor', url: 'csmonitor.com', bias: 'Center' },
  ];
  
  if (echoResult.diversityScore < 50) {
    recs.push({
      type: 'diversity',
      title: 'Broaden Your Sources',
      description: 'Try reading from these high-credibility, diverse sources:',
      sources: reliableSources.slice(0, 4),
    });
  }
  
  if (echoResult.topicConcentration > 60) {
    recs.push({
      type: 'topics',
      title: 'Explore New Topics',
      description: 'Your content is concentrated in a few topics. Try exploring different subject areas to get a more complete picture.',
    });
  }
  
  if (echoResult.biasDistribution.center < 20) {
    recs.push({
      type: 'balance',
      title: 'Seek Center Ground',
      description: 'Most of your content comes from politically leaning sources. Try starting with centrist wire services for baseline reporting.',
      sources: reliableSources.filter(s => s.bias === 'Center').slice(0, 3),
    });
  }
  
  return recs;
}

// Generate counter-arguments for a given text
export function generateCounterPerspective(text, currentBias) {
  // This is a simplified rule-based counter-perspective generator
  // The AI engine provides much better results when enabled
  const result = {
    available: true,
    perspectives: [],
  };
  
  const keywords = extractKeywords(text, 5);
  const topKeywords = keywords.map(k => k.word);
  
  if (currentBias && currentBias < -0.5) {
    result.perspectives.push({
      viewpoint: 'Conservative',
      summary: `A right-leaning perspective might emphasize: individual liberty, market-based solutions, limited government intervention, and traditional values in relation to ${topKeywords.slice(0, 3).join(', ')}.`,
      suggestedSources: ['Wall Street Journal', 'National Review', 'The Economist'],
    });
  }
  
  if (currentBias && currentBias > 0.5) {
    result.perspectives.push({
      viewpoint: 'Progressive',
      summary: `A left-leaning perspective might emphasize: systemic factors, community impact, equity considerations, and structural reform regarding ${topKeywords.slice(0, 3).join(', ')}.`,
      suggestedSources: ['The Guardian', 'NPR', 'The Atlantic'],
    });
  }
  
  result.perspectives.push({
    viewpoint: 'Centrist/Neutral',
    summary: `A balanced assessment would examine multiple data sources, consider stakeholder impacts from different angles, and focus on evidence-based analysis of ${topKeywords.slice(0, 3).join(', ')}.`,
    suggestedSources: ['Reuters', 'Associated Press', 'BBC News'],
  });
  
  return result;
}
