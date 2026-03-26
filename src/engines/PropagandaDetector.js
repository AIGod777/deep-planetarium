// ClearView — Propaganda Detection Engine
// 18 propaganda technique detectors, all rule-based, fully client-side

import { tokenize, sentimentScore } from '../utils/text.js';

// === Technique Definitions ===
const TECHNIQUES = {
  loaded_language: {
    name: 'Loaded Language',
    description: 'Using emotionally charged words to influence opinion without evidence',
    severity: 'high',
    color: '#ef4444',
    keywords: [
      'shocking','outrageous','devastating','horrific','disgusting','despicable',
      'terrifying','catastrophic','nightmarish','abomination','atrocity','travesty',
      'sickening','appalling','monstrous','grotesque','obscene','vile','heinous',
      'unforgivable','unprecedented','explosive','bombshell','slam','blast','rip',
      'savage','destroy','crush','annihilate','obliterate','decimate',
    ],
    patterns: [
      /\b(absolute|utter|complete|total)\s+(disaster|failure|catastrophe|nightmare)\b/gi,
      /\b(never before|like never|worst ever|most dangerous)\b/gi,
    ],
  },

  name_calling: {
    name: 'Name Calling / Labeling',
    description: 'Attaching negative labels to discredit without evidence',
    severity: 'high',
    color: '#ec4899',
    keywords: [
      'radical','extremist','terrorist','traitor','puppet','shill','sheep',
      'snowflake','libtard','fascist','nazi','communist','socialist','elitist',
      'globalist','woke','bigot','racist','deplorable','thug','mob','cult',
      'brainwashed','grifter','hack','fraud','phony','fake','crook','liar',
    ],
    patterns: [
      /\bso[\s-]called\s+\w+/gi,
      /\b(radical|extreme|dangerous)\s+(left|right|liberal|conservative)/gi,
    ],
  },

  flag_waving: {
    name: 'Flag Waving',
    description: 'Exploiting patriotic or group feelings to justify arguments',
    severity: 'medium',
    color: '#8b5cf6',
    keywords: [
      'patriot','patriotic','our country','this great nation','real americans',
      'founding fathers','freedom','liberty','our values','our way of life',
      'american dream','national security','homeland','defend our',
      'true believers','our people','our heritage','our traditions',
    ],
    patterns: [
      /\b(real|true|proud)\s+(american|patriot|citizen)s?\b/gi,
      /\bwe\s+the\s+people\b/gi,
      /\b(stand|fight|die)\s+(for|with)\s+(our|this)\s+(country|nation|freedom)\b/gi,
    ],
  },

  appeal_to_fear: {
    name: 'Appeal to Fear / Prejudice',
    description: 'Using fear or prejudice rather than evidence to persuade',
    severity: 'high',
    color: '#f59e0b',
    keywords: [
      'threat','danger','unsafe','invasion','flood','swarm','takeover','overrun',
      'collapse','end of','doomsday','apocalypse','armageddon','extinction',
      'genocide','replacement','eliminate','eradicate','purge','cleanse',
    ],
    patterns: [
      /\bif\s+we\s+don['']?t\s+act\s+now\b/gi,
      /\b(your|our)\s+(children|family|future)\s+(is|are)\s+(at risk|in danger|threatened)\b/gi,
      /\bthey\s+(are coming|will take|want to destroy)\b/gi,
      /\bbefore\s+it['']?s\s+too\s+late\b/gi,
    ],
  },

  bandwagon: {
    name: 'Bandwagon / Appeal to Popularity',
    description: 'Claiming something is true because many people believe it',
    severity: 'medium',
    color: '#3b82f6',
    keywords: [
      'everyone knows','everybody thinks','most people','the majority',
      'millions of','growing movement','wave of support','widespread',
    ],
    patterns: [
      /\b(everyone|everybody|all|most)\s+(knows?|agrees?|thinks?|believes?|says?)\b/gi,
      /\b(millions|thousands|countless)\s+(of\s+)?(people|americans|citizens)\s+(agree|support|know|believe)\b/gi,
      /\bjoin\s+the\s+(movement|fight|millions)\b/gi,
      /\b(growing|massive|huge)\s+(number|wave|movement|support)\b/gi,
    ],
  },

  whataboutism: {
    name: 'Whataboutism',
    description: 'Deflecting criticism by pointing to others\' faults',
    severity: 'medium',
    color: '#06b6d4',
    keywords: [],
    patterns: [
      /\bwhat\s+about\b/gi,
      /\bbut\s+what\s+about\b/gi,
      /\byeah\s+but\s+(they|he|she|you|obama|trump|biden)\b/gi,
      /\b(but|and)\s+(they|he|she)\s+(also|did|does|too)\b/gi,
      /\bhow\s+come\s+(nobody|no one)\s+(talks?|mentions?|cares?|says?)\s+about\b/gi,
    ],
  },

  straw_man: {
    name: 'Straw Man',
    description: 'Misrepresenting someone\'s position to make it easier to attack',
    severity: 'high',
    color: '#f97316',
    keywords: [],
    patterns: [
      /\bso\s+(you['']re|you\s+are)\s+saying\b/gi,
      /\bwhat\s+(they|you)\s+(really|actually)\s+(want|mean|think)\b/gi,
      /\b(they|liberals|conservatives)\s+(want|think)\s+(everyone|all|every|us)\s+to\b/gi,
      /\bnext\s+(they['']ll|you['']ll)\s+(want|say|tell)\b/gi,
      /\bthat['']?s\s+like\s+saying\b/gi,
    ],
  },

  red_herring: {
    name: 'Red Herring',
    description: 'Introducing irrelevant information to divert attention',
    severity: 'medium',
    color: '#a855f7',
    keywords: [],
    patterns: [
      /\bthe\s+real\s+(issue|problem|question)\s+is\b/gi,
      /\bwhat\s+we\s+should\s+(really|actually)\s+(be\s+)?(talking|asking|worried)\b/gi,
      /\bforget\s+about\s+that/gi,
      /\b(but|anyway)\s+let['']?s\s+talk\s+about\b/gi,
      /\bthat['']?s\s+not\s+(even\s+)?the\s+(point|issue|question)\b/gi,
    ],
  },

  false_dilemma: {
    name: 'False Dilemma',
    description: 'Presenting only two options when more exist',
    severity: 'high',
    color: '#e11d48',
    keywords: [],
    patterns: [
      /\b(you['']?re\s+)?either\s+.{3,40}\s+or\s+/gi,
      /\byou\s+(can|have\s+to)\s+(only|either)\b/gi,
      /\bit['']?s\s+(either|simple|clear):\s*.+\s+or\s+/gi,
      /\bthere\s+(are|is)\s+(only\s+)?(two|2)\s+(choices?|options?|ways?)\b/gi,
      /\byou['']?re\s+(with\s+us|against\s+us|for|against)\b/gi,
      /\bif\s+you['']?re\s+not\s+.{3,20}\s+then\s+you['']?re\b/gi,
    ],
  },

  repetition: {
    name: 'Repetition',
    description: 'Repeating the same message to make it seem more true',
    severity: 'low',
    color: '#6366f1',
    detect: function(text) {
      const sentences = text.split(/[.!?]+/).map(s => s.trim().toLowerCase()).filter(s => s.length > 10);
      const phraseMap = {};
      const repeatedPhrases = [];
      
      // Check for repeated significant phrases (3+ words)
      const words = tokenize(text);
      for (let i = 0; i < words.length - 2; i++) {
        const trigram = words.slice(i, i + 3).join(' ');
        phraseMap[trigram] = (phraseMap[trigram] || 0) + 1;
      }
      
      Object.entries(phraseMap).forEach(([phrase, count]) => {
        if (count >= 3) {
          repeatedPhrases.push({ phrase, count });
        }
      });
      
      return {
        detected: repeatedPhrases.length > 0,
        confidence: Math.min(1, repeatedPhrases.length * 0.3),
        details: repeatedPhrases,
      };
    },
  },

  slogans: {
    name: 'Slogans',
    description: 'Using catchy phrases that bypass critical thinking',
    severity: 'medium',
    color: '#14b8a6',
    keywords: [],
    patterns: [
      // Short, catchy, all-caps or exclamation-heavy phrases
      /[A-Z]{2,}(\s+[A-Z]{2,}){1,}/g, // ALL CAPS phrases
      /!{2,}/g,
      /\b(make\s+\w+\s+great\s+again)\b/gi,
      /\b(lock\s+(them|her|him)\s+up)\b/gi,
      /\b(build\s+the\s+wall)\b/gi,
      /\b(say\s+(no|yes)\s+to)\b/gi,
      /\b(stand\s+up\s+for|fight\s+for|take\s+back)\b/gi,
    ],
    detect: function(text) {
      // Detect slogan-like patterns: short, memorable, imperative
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
      const sloganLike = sentences.filter(s => {
        const trimmed = s.trim();
        const words = trimmed.split(/\s+/);
        const isShort = words.length <= 8 && words.length >= 2;
        const hasExclamation = trimmed.endsWith('!') || text.includes(trimmed + '!');
        const isAllCaps = trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed);
        return isShort && (hasExclamation || isAllCaps);
      });
      
      return {
        detected: sloganLike.length > 0,
        confidence: Math.min(1, sloganLike.length * 0.4),
        details: sloganLike.map(s => s.trim()),
      };
    },
  },

  appeal_to_authority: {
    name: 'Appeal to Authority',
    description: 'Using authority figures to validate claims without proper evidence',
    severity: 'medium',
    color: '#0ea5e9',
    keywords: [],
    patterns: [
      /\b(experts?|scientists?|doctors?|studies?|research)\s+(say|show|prove|confirm|agree)\b/gi,
      /\baccording\s+to\s+(experts?|scientists?|sources?)\b/gi,
      /\b(many|most|top|leading|renowned)\s+(experts?|scientists?|doctors?|researchers?)\b/gi,
      /\bit['']?s\s+(been\s+)?(proven|shown|confirmed|established)\b/gi,
      /\btrust\s+(the\s+)?(science|experts?|data)\b/gi,
    ],
  },

  exaggeration: {
    name: 'Exaggeration / Hyperbole',
    description: 'Grossly overstating claims to manipulate emotions',
    severity: 'medium',
    color: '#fb923c',
    keywords: [
      'always','never','everyone','nobody','nothing','everything','impossible',
      'literally','absolutely','completely','totally','entirely','perfectly',
      'greatest','worst','best','biggest','smallest','most','least',
      'billion','trillion','infinity','forever','eternal',
    ],
    patterns: [
      /\b(the\s+)?(single\s+)?(greatest|worst|biggest|most\s+\w+)\s+(in\s+)?(history|ever|of\s+all\s+time)\b/gi,
      /\b(always|never|every\s+single|not\s+a\s+single)\b/gi,
      /\bliterally\s+(the|everyone|nobody|always|never|killing|dying|destroying)\b/gi,
    ],
  },

  doubt: {
    name: 'Casting Doubt',
    description: 'Questioning credibility without providing evidence',
    severity: 'medium',
    color: '#78716c',
    keywords: [],
    patterns: [
      /\b(can\s+we\s+(really|truly)|do\s+we\s+really)\s+(trust|believe|know)\b/gi,
      /\b(who\s+(really|actually))\s+(knows?|benefits?|controls?|runs?)\b/gi,
      /\bjust\s+(asking|saying|wondering)\b/gi,
      /\b(think\s+about\s+it|makes?\s+you\s+(think|wonder))\b/gi,
      /\bfollow\s+the\s+money\b/gi,
      /\b(so[\s-]called|alleged|supposed|self[\s-]proclaimed)\b/gi,
      /\bis\s+it\s+(really|truly|actually)\s+a\s+coincidence\b/gi,
    ],
  },

  glittering_generalities: {
    name: 'Glittering Generalities',
    description: 'Using vague, positive-sounding phrases with no real substance',
    severity: 'medium',
    color: '#fbbf24',
    keywords: [
      'freedom','democracy','justice','liberty','values','principles','integrity',
      'honor','truth','rights','progress','innovation','unity','prosperity',
      'strength','courage','hope','change','future','promise','vision',
    ],
    patterns: [
      /\b(fight|stand)\s+for\s+(freedom|democracy|justice|liberty|our\s+values)\b/gi,
      /\b(restore|protect|defend|save)\s+(our|your)\s+(freedom|democracy|rights|future|values)\b/gi,
    ],
  },

  transfer: {
    name: 'Transfer',
    description: 'Associating something with a respected or hated symbol to transfer feelings',
    severity: 'medium',
    color: '#22d3ee',
    keywords: [],
    patterns: [
      /\b(just\s+like|reminds?\s+(me\s+)?of|same\s+as|echoes?\s+of)\s+(hitler|nazi|stalin|communist|fascist|martin\s+luther|gandhi|jesus|founding\s+fathers)\b/gi,
      /\b(this\s+is\s+)?(like\s+)?(1984|nazi\s+germany|soviet|communist\s+china|north\s+korea)\b/gi,
    ],
  },

  testimonial: {
    name: 'Testimonial',
    description: 'Using endorsements from respected or famous people',
    severity: 'low',
    color: '#84cc16',
    keywords: [],
    patterns: [
      /\b(endorsed?\s+by|supported?\s+by|backed?\s+by|approved?\s+by)\b/gi,
      /\b(celebrity|influencer|star|icon|legend)\s+(says?|supports?|endorses?|backs?|recommends?)\b/gi,
      /\beven\s+(he|she|they|[A-Z]\w+)\s+(says?|agrees?|thinks?|supports?)\b/gi,
    ],
  },

  card_stacking: {
    name: 'Card Stacking',
    description: 'Presenting only favorable information while hiding negative facts',
    severity: 'high',
    color: '#dc2626',
    keywords: [],
    patterns: [
      /\b(the\s+)?media\s+(won['']t|doesn['']t|refuses?\s+to|is\s+hiding|is\s+covering\s+up)\b/gi,
      /\bwhat\s+(they|the\s+media|mainstream)\s+(don['']t|won['']t|refuse)\s+tell\s+you\b/gi,
      /\b(hidden|suppressed|censored|banned|silenced)\s+(truth|facts?|information|evidence|data)\b/gi,
      /\bthey\s+don['']t\s+want\s+you\s+to\s+know\b/gi,
    ],
  },
};

// === Engagement Bait Detection ===
const ENGAGEMENT_BAIT_PATTERNS = [
  { pattern: /\bshare\s+(this|if|before)\b/gi, type: 'share_bait' },
  { pattern: /\b(like|retweet|rt)\s+(if|this)\b/gi, type: 'engagement_bait' },
  { pattern: /\btag\s+(someone|a\s+friend|your)\b/gi, type: 'tag_bait' },
  { pattern: /\b(you\s+won['']t\s+believe|what\s+happens?\s+next|wait\s+(for|til|until)\s+(the|it))\b/gi, type: 'clickbait' },
  { pattern: /\b(gone\s+wrong|gone\s+viral|breaking|just\s+in|developing)\b/gi, type: 'urgency_bait' },
  { pattern: /\blink\s+in\s+(bio|comments?|description)\b/gi, type: 'traffic_bait' },
  { pattern: /\b(thread|🧵)\b/gi, type: 'thread_hook' },
  { pattern: /\b\d+\s+things?\s+(you|that|about|every)\b/gi, type: 'listicle_bait' },
];

// === Main Detection Function ===
export function detectPropaganda(text, options = {}) {
  const results = {
    detected: false,
    overallScore: 0, // 0-100, higher = more propaganda
    techniques: [],
    engagementBait: [],
    emotionalManipulation: 0,
    spans: [], // for text highlighting
    summary: '',
  };
  
  if (!text || text.trim().length < 10) {
    return results;
  }
  
  const sensitivity = options.sensitivity || 'balanced';
  const thresholds = {
    conservative: 0.6,
    balanced: 0.35,
    aggressive: 0.15,
  };
  const threshold = thresholds[sensitivity] || 0.35;
  
  let totalScore = 0;
  let detectionCount = 0;
  
  // Check each technique
  Object.entries(TECHNIQUES).forEach(([key, technique]) => {
    const techResult = detectTechnique(text, key, technique);
    
    if (techResult.confidence >= threshold) {
      results.techniques.push({
        id: key,
        name: technique.name,
        description: technique.description,
        severity: technique.severity,
        color: technique.color,
        confidence: techResult.confidence,
        matches: techResult.matches,
        details: techResult.details,
      });
      
      results.spans.push(...techResult.spans);
      
      const severityWeight = { high: 3, medium: 2, low: 1 }[technique.severity];
      totalScore += techResult.confidence * severityWeight * 10;
      detectionCount++;
    }
  });
  
  // Check engagement bait
  ENGAGEMENT_BAIT_PATTERNS.forEach(({ pattern, type }) => {
    const matches = text.match(pattern);
    if (matches) {
      results.engagementBait.push({
        type,
        count: matches.length,
        matches: matches.map(m => m),
      });
      totalScore += 3;
    }
  });
  
  // Emotional manipulation score based on sentiment extremity
  const sentiment = sentimentScore(text);
  results.emotionalManipulation = Math.round(Math.abs(sentiment.score) * 100);
  if (Math.abs(sentiment.score) > 0.5) {
    totalScore += Math.abs(sentiment.score) * 15;
  }
  
  // Normalize score to 0-100
  results.overallScore = Math.min(100, Math.round(totalScore));
  results.detected = results.techniques.length > 0 || results.engagementBait.length > 0;
  
  // Generate summary
  if (results.techniques.length === 0) {
    results.summary = 'No significant propaganda techniques detected.';
  } else if (results.techniques.length <= 2) {
    results.summary = `Found ${results.techniques.length} propaganda technique${results.techniques.length > 1 ? 's' : ''}: ${results.techniques.map(t => t.name).join(', ')}.`;
  } else {
    results.summary = `⚠️ Heavy propaganda detected! Found ${results.techniques.length} techniques including ${results.techniques.slice(0, 3).map(t => t.name).join(', ')}.`;
  }
  
  return results;
}

function detectTechnique(text, key, technique) {
  const result = {
    confidence: 0,
    matches: [],
    spans: [],
    details: null,
  };
  
  // Custom detector
  if (technique.detect) {
    const custom = technique.detect(text);
    if (custom.detected) {
      result.confidence = Math.max(result.confidence, custom.confidence);
      result.details = custom.details;
    }
  }
  
  // Keyword matching
  if (technique.keywords && technique.keywords.length > 0) {
    const lower = text.toLowerCase();
    let keywordHits = 0;
    
    technique.keywords.forEach(kw => {
      const idx = lower.indexOf(kw);
      if (idx !== -1) {
        keywordHits++;
        result.matches.push(kw);
        result.spans.push({
          start: idx,
          end: idx + kw.length,
          type: key.replace(/_/g, '-'),
          label: technique.name,
        });
      }
    });
    
    if (keywordHits > 0) {
      result.confidence = Math.max(result.confidence, Math.min(1, keywordHits * 0.25));
    }
  }
  
  // Pattern matching
  if (technique.patterns) {
    technique.patterns.forEach(pattern => {
      const regex = new RegExp(pattern.source, pattern.flags);
      let match;
      while ((match = regex.exec(text)) !== null) {
        result.matches.push(match[0]);
        result.spans.push({
          start: match.index,
          end: match.index + match[0].length,
          type: key.replace(/_/g, '-'),
          label: technique.name,
        });
        result.confidence = Math.max(result.confidence, 0.5);
      }
    });
    
    if (result.matches.length > 2) {
      result.confidence = Math.min(1, result.confidence + result.matches.length * 0.1);
    }
  }
  
  return result;
}

// Export technique list for UI
export function getTechniqueList() {
  return Object.entries(TECHNIQUES).map(([key, t]) => ({
    id: key,
    name: t.name,
    description: t.description,
    severity: t.severity,
    color: t.color,
  }));
}

// Calculate health score (0-100, higher is healthier/cleaner)
export function calculateHealthScore(propagandaResult) {
  return Math.max(0, 100 - propagandaResult.overallScore);
}
