// ClearView — Source Credibility Engine
// Built-in database + heuristic scoring, fully client-side

// === Source Credibility Database ===
// Scores: 0-100 (0 = least credible, 100 = most credible)
// Based on aggregated data from MBFC, NewsGuard, and academic research
const SOURCES = {
  // === Very High Credibility (85-100) ===
  'reuters.com': { score: 95, name: 'Reuters', type: 'wire_service', bias: 'center', factual: 'very_high' },
  'apnews.com': { score: 95, name: 'Associated Press', type: 'wire_service', bias: 'center', factual: 'very_high' },
  'bbc.com': { score: 90, name: 'BBC News', type: 'news', bias: 'center', factual: 'very_high' },
  'bbc.co.uk': { score: 90, name: 'BBC News', type: 'news', bias: 'center', factual: 'very_high' },
  'pbs.org': { score: 90, name: 'PBS NewsHour', type: 'news', bias: 'center', factual: 'very_high' },
  'npr.org': { score: 88, name: 'NPR', type: 'news', bias: 'left-center', factual: 'very_high' },
  'csmonitor.com': { score: 88, name: 'Christian Science Monitor', type: 'news', bias: 'center', factual: 'very_high' },
  'economist.com': { score: 88, name: 'The Economist', type: 'news', bias: 'center', factual: 'very_high' },
  'nature.com': { score: 95, name: 'Nature', type: 'scientific', bias: 'center', factual: 'very_high' },
  'science.org': { score: 95, name: 'Science', type: 'scientific', bias: 'center', factual: 'very_high' },
  'snopes.com': { score: 92, name: 'Snopes', type: 'fact_check', bias: 'center', factual: 'very_high' },
  'politifact.com': { score: 90, name: 'PolitiFact', type: 'fact_check', bias: 'center', factual: 'very_high' },
  'factcheck.org': { score: 92, name: 'FactCheck.org', type: 'fact_check', bias: 'center', factual: 'very_high' },
  'c-span.org': { score: 92, name: 'C-SPAN', type: 'news', bias: 'center', factual: 'very_high' },
  'propublica.org': { score: 90, name: 'ProPublica', type: 'investigative', bias: 'left-center', factual: 'very_high' },
  'lancet.com': { score: 95, name: 'The Lancet', type: 'scientific', bias: 'center', factual: 'very_high' },
  'nejm.org': { score: 95, name: 'NEJM', type: 'scientific', bias: 'center', factual: 'very_high' },
  'sciencedirect.com': { score: 90, name: 'ScienceDirect', type: 'scientific', bias: 'center', factual: 'very_high' },
  'who.int': { score: 88, name: 'World Health Organization', type: 'organization', bias: 'center', factual: 'very_high' },
  'un.org': { score: 85, name: 'United Nations', type: 'organization', bias: 'center', factual: 'very_high' },
  'fullfact.org': { score: 90, name: 'Full Fact', type: 'fact_check', bias: 'center', factual: 'very_high' },

  // === High Credibility (70-84) ===
  'nytimes.com': { score: 82, name: 'New York Times', type: 'news', bias: 'left-center', factual: 'high' },
  'washingtonpost.com': { score: 80, name: 'Washington Post', type: 'news', bias: 'left-center', factual: 'high' },
  'wsj.com': { score: 82, name: 'Wall Street Journal', type: 'news', bias: 'right-center', factual: 'high' },
  'theguardian.com': { score: 78, name: 'The Guardian', type: 'news', bias: 'left-center', factual: 'high' },
  'usatoday.com': { score: 76, name: 'USA Today', type: 'news', bias: 'center', factual: 'high' },
  'thehill.com': { score: 74, name: 'The Hill', type: 'news', bias: 'center', factual: 'high' },
  'abcnews.go.com': { score: 76, name: 'ABC News', type: 'news', bias: 'left-center', factual: 'high' },
  'cbsnews.com': { score: 76, name: 'CBS News', type: 'news', bias: 'left-center', factual: 'high' },
  'nbcnews.com': { score: 74, name: 'NBC News', type: 'news', bias: 'left-center', factual: 'high' },
  'bloomberg.com': { score: 82, name: 'Bloomberg', type: 'news', bias: 'center', factual: 'high' },
  'ft.com': { score: 84, name: 'Financial Times', type: 'news', bias: 'center', factual: 'high' },
  'time.com': { score: 74, name: 'TIME', type: 'news', bias: 'left-center', factual: 'high' },
  'politico.com': { score: 76, name: 'Politico', type: 'news', bias: 'center', factual: 'high' },
  'theatlantic.com': { score: 76, name: 'The Atlantic', type: 'news', bias: 'left-center', factual: 'high' },
  'axios.com': { score: 78, name: 'Axios', type: 'news', bias: 'center', factual: 'high' },
  'aljazeera.com': { score: 72, name: 'Al Jazeera', type: 'news', bias: 'left-center', factual: 'high', note: 'Qatar state-funded' },
  'dw.com': { score: 80, name: 'Deutsche Welle', type: 'news', bias: 'center', factual: 'high' },
  'france24.com': { score: 78, name: 'France 24', type: 'news', bias: 'center', factual: 'high' },
  'abc.net.au': { score: 82, name: 'ABC Australia', type: 'news', bias: 'center', factual: 'high' },
  'cbc.ca': { score: 80, name: 'CBC News', type: 'news', bias: 'left-center', factual: 'high' },
  'scmp.com': { score: 72, name: 'South China Morning Post', type: 'news', bias: 'center', factual: 'high' },
  'japantimes.co.jp': { score: 75, name: 'Japan Times', type: 'news', bias: 'center', factual: 'high' },
  'nikkei.com': { score: 78, name: 'Nikkei Asia', type: 'news', bias: 'center', factual: 'high' },
  'theglobeandmail.com': { score: 78, name: 'Globe and Mail', type: 'news', bias: 'center', factual: 'high' },
  'independent.co.uk': { score: 70, name: 'The Independent', type: 'news', bias: 'left-center', factual: 'high' },
  'telegraph.co.uk': { score: 72, name: 'The Telegraph', type: 'news', bias: 'right-center', factual: 'high' },
  'newscientist.com': { score: 82, name: 'New Scientist', type: 'scientific', bias: 'center', factual: 'high' },
  'scientificamerican.com': { score: 82, name: 'Scientific American', type: 'scientific', bias: 'left-center', factual: 'high' },
  'arstechnica.com': { score: 80, name: 'Ars Technica', type: 'tech', bias: 'center', factual: 'high' },
  'wired.com': { score: 76, name: 'Wired', type: 'tech', bias: 'left-center', factual: 'high' },
  'technologyreview.com': { score: 82, name: 'MIT Technology Review', type: 'tech', bias: 'center', factual: 'high' },
  'theverge.com': { score: 74, name: 'The Verge', type: 'tech', bias: 'left-center', factual: 'high' },
  'techcrunch.com': { score: 74, name: 'TechCrunch', type: 'tech', bias: 'center', factual: 'high' },
  'foreignaffairs.com': { score: 82, name: 'Foreign Affairs', type: 'news', bias: 'center', factual: 'high' },
  'foreignpolicy.com': { score: 80, name: 'Foreign Policy', type: 'news', bias: 'center', factual: 'high' },
  'newyorker.com': { score: 78, name: 'The New Yorker', type: 'news', bias: 'left-center', factual: 'high' },
  'theconversation.com': { score: 80, name: 'The Conversation', type: 'academic', bias: 'center', factual: 'high' },
  'bellingcat.com': { score: 85, name: 'Bellingcat', type: 'investigative', bias: 'center', factual: 'very_high' },
  'icij.org': { score: 88, name: 'ICIJ', type: 'investigative', bias: 'center', factual: 'very_high' },
  'afp.com': { score: 88, name: 'AFP', type: 'wire_service', bias: 'center', factual: 'very_high' },
  'efe.com': { score: 82, name: 'EFE', type: 'wire_service', bias: 'center', factual: 'high' },
  'kyodonews.net': { score: 80, name: 'Kyodo News', type: 'wire_service', bias: 'center', factual: 'high' },
  'marketplace.org': { score: 78, name: 'Marketplace', type: 'news', bias: 'center', factual: 'high' },
  'theintercept.com': { score: 70, name: 'The Intercept', type: 'investigative', bias: 'left', factual: 'high' },

  // === Mixed Credibility (50-69) ===
  'cnn.com': { score: 65, name: 'CNN', type: 'news', bias: 'left', factual: 'mixed' },
  'foxnews.com': { score: 55, name: 'Fox News', type: 'news', bias: 'right', factual: 'mixed' },
  'msnbc.com': { score: 58, name: 'MSNBC', type: 'news', bias: 'left', factual: 'mixed' },
  'huffpost.com': { score: 55, name: 'HuffPost', type: 'news', bias: 'left', factual: 'mixed' },
  'nypost.com': { score: 55, name: 'New York Post', type: 'news', bias: 'right-center', factual: 'mixed' },
  'vox.com': { score: 60, name: 'Vox', type: 'news', bias: 'left', factual: 'mixed' },
  'slate.com': { score: 58, name: 'Slate', type: 'news', bias: 'left', factual: 'mixed' },
  'vice.com': { score: 55, name: 'VICE', type: 'news', bias: 'left', factual: 'mixed' },
  'dailymail.co.uk': { score: 45, name: 'Daily Mail', type: 'tabloid', bias: 'right', factual: 'mixed' },
  'washingtonexaminer.com': { score: 52, name: 'Washington Examiner', type: 'news', bias: 'right', factual: 'mixed' },
  'nationalreview.com': { score: 58, name: 'National Review', type: 'news', bias: 'right', factual: 'mixed' },
  'motherjones.com': { score: 55, name: 'Mother Jones', type: 'news', bias: 'left', factual: 'mixed' },
  'jacobin.com': { score: 52, name: 'Jacobin', type: 'opinion', bias: 'far-left', factual: 'mixed' },
  'reason.com': { score: 60, name: 'Reason', type: 'news', bias: 'right-center', factual: 'mostly_factual' },
  'thesun.co.uk': { score: 42, name: 'The Sun', type: 'tabloid', bias: 'right', factual: 'mixed' },
  'mirror.co.uk': { score: 45, name: 'Daily Mirror', type: 'tabloid', bias: 'left', factual: 'mixed' },
  'sky.com': { score: 68, name: 'Sky News', type: 'news', bias: 'center', factual: 'mostly_factual' },
  'news.com.au': { score: 55, name: 'News.com.au', type: 'news', bias: 'right-center', factual: 'mixed' },
  'foxbusiness.com': { score: 52, name: 'Fox Business', type: 'news', bias: 'right', factual: 'mixed' },
  'businessinsider.com': { score: 62, name: 'Business Insider', type: 'news', bias: 'left-center', factual: 'mostly_factual' },
  'buzzfeednews.com': { score: 58, name: 'BuzzFeed News', type: 'news', bias: 'left-center', factual: 'mixed' },
  'thedailybeast.com': { score: 50, name: 'The Daily Beast', type: 'news', bias: 'left', factual: 'mixed' },
  'salon.com': { score: 48, name: 'Salon', type: 'news', bias: 'left', factual: 'mixed' },
  'mediaite.com': { score: 55, name: 'Mediaite', type: 'news', bias: 'left-center', factual: 'mostly_factual' },
  'commondreams.org': { score: 50, name: 'Common Dreams', type: 'news', bias: 'far-left', factual: 'mixed' },
  'spectator.co.uk': { score: 60, name: 'The Spectator', type: 'news', bias: 'right', factual: 'mostly_factual' },
  'weeklystandard.com': { score: 55, name: 'The Weekly Standard', type: 'news', bias: 'right-center', factual: 'mostly_factual' },
  'freebeacon.com': { score: 52, name: 'Washington Free Beacon', type: 'news', bias: 'right', factual: 'mixed' },
  'elpais.com': { score: 72, name: 'El País', type: 'news', bias: 'left-center', factual: 'high' },
  'lemonde.fr': { score: 78, name: 'Le Monde', type: 'news', bias: 'left-center', factual: 'high' },
  'spiegel.de': { score: 76, name: 'Der Spiegel', type: 'news', bias: 'left-center', factual: 'high' },
  'timesofisrael.com': { score: 68, name: 'Times of Israel', type: 'news', bias: 'center', factual: 'mostly_factual' },
  'haaretz.com': { score: 72, name: 'Haaretz', type: 'news', bias: 'left-center', factual: 'high' },
  'hindustantimes.com': { score: 62, name: 'Hindustan Times', type: 'news', bias: 'center', factual: 'mostly_factual' },
  'timesofindia.indiatimes.com': { score: 58, name: 'Times of India', type: 'news', bias: 'center', factual: 'mixed' },

  // === Low Credibility (25-49) ===
  'dailywire.com': { score: 42, name: 'Daily Wire', type: 'news', bias: 'right', factual: 'mixed' },
  'thefederalist.com': { score: 38, name: 'The Federalist', type: 'opinion', bias: 'right', factual: 'mixed' },
  'breitbart.com': { score: 25, name: 'Breitbart', type: 'news', bias: 'far-right', factual: 'low' },
  'newsmax.com': { score: 32, name: 'Newsmax', type: 'news', bias: 'far-right', factual: 'low' },
  'oann.com': { score: 22, name: 'OANN', type: 'news', bias: 'far-right', factual: 'low' },
  'epochtimes.com': { score: 28, name: 'Epoch Times', type: 'news', bias: 'far-right', factual: 'low' },
  'rawstory.com': { score: 35, name: 'Raw Story', type: 'news', bias: 'far-left', factual: 'mixed' },
  'townhall.com': { score: 35, name: 'Townhall', type: 'opinion', bias: 'right', factual: 'mixed' },
  'washingtontimes.com': { score: 42, name: 'Washington Times', type: 'news', bias: 'right', factual: 'mixed' },
  'occupydemocrats.com': { score: 30, name: 'Occupy Democrats', type: 'news', bias: 'far-left', factual: 'mixed' },
  'bipartisanreport.com': { score: 28, name: 'Bipartisan Report', type: 'news', bias: 'far-left', factual: 'low' },
  'palmerreport.com': { score: 25, name: 'Palmer Report', type: 'news', bias: 'far-left', factual: 'low' },
  'blaze.com': { score: 35, name: 'The Blaze', type: 'news', bias: 'far-right', factual: 'mixed' },
  'theblaze.com': { score: 35, name: 'The Blaze', type: 'news', bias: 'far-right', factual: 'mixed' },
  'dailycaller.com': { score: 40, name: 'Daily Caller', type: 'news', bias: 'right', factual: 'mixed' },
  'westernjournal.com': { score: 32, name: 'Western Journal', type: 'news', bias: 'far-right', factual: 'low' },
  'theepochtimes.com': { score: 28, name: 'Epoch Times', type: 'news', bias: 'far-right', factual: 'low' },
  'redstate.com': { score: 38, name: 'RedState', type: 'opinion', bias: 'right', factual: 'mixed' },
  'dailykos.com': { score: 35, name: 'Daily Kos', type: 'opinion', bias: 'far-left', factual: 'mixed' },
  'alternet.org': { score: 35, name: 'AlterNet', type: 'news', bias: 'far-left', factual: 'mixed' },

  // === Very Low Credibility (0-24) ===
  'infowars.com': { score: 5, name: 'InfoWars', type: 'conspiracy', bias: 'far-right', factual: 'very_low' },
  'thegatewaypundit.com': { score: 10, name: 'Gateway Pundit', type: 'news', bias: 'far-right', factual: 'very_low' },
  'naturalnews.com': { score: 5, name: 'Natural News', type: 'pseudoscience', bias: 'conspiracy', factual: 'very_low' },
  'zerohedge.com': { score: 18, name: 'ZeroHedge', type: 'news', bias: 'far-right', factual: 'low' },
  'rt.com': { score: 15, name: 'RT', type: 'state_media', bias: 'right', factual: 'very_low', note: 'Russian state-funded media' },
  'sputniknews.com': { score: 10, name: 'Sputnik', type: 'state_media', bias: 'right', factual: 'very_low', note: 'Russian state-funded media' },
  'globalresearch.ca': { score: 8, name: 'Global Research', type: 'conspiracy', bias: 'conspiracy', factual: 'very_low' },
  'beforeitsnews.com': { score: 5, name: 'Before It\'s News', type: 'conspiracy', bias: 'conspiracy', factual: 'very_low' },
  'yournewswire.com': { score: 3, name: 'Your News Wire', type: 'fake_news', bias: 'conspiracy', factual: 'very_low' },
  'worldtruth.tv': { score: 3, name: 'World Truth TV', type: 'fake_news', bias: 'conspiracy', factual: 'very_low' },
  'neonnettle.com': { score: 5, name: 'Neon Nettle', type: 'fake_news', bias: 'far-right', factual: 'very_low' },
  'newspunch.com': { score: 5, name: 'NewsPunch', type: 'fake_news', bias: 'conspiracy', factual: 'very_low' },
  'collective-evolution.com': { score: 8, name: 'Collective Evolution', type: 'pseudoscience', bias: 'conspiracy', factual: 'very_low' },
  'thepeoplesvoice.tv': { score: 3, name: "The People's Voice", type: 'fake_news', bias: 'conspiracy', factual: 'very_low' },
  'globalresearch.org': { score: 8, name: 'Global Research', type: 'conspiracy', bias: 'conspiracy', factual: 'very_low' },
  'xinhuanet.com': { score: 20, name: 'Xinhua', type: 'state_media', bias: 'center', factual: 'low', note: 'Chinese state-run media' },
  'cgtn.com': { score: 18, name: 'CGTN', type: 'state_media', bias: 'center', factual: 'low', note: 'Chinese state-run media' },
  'presstv.ir': { score: 12, name: 'Press TV', type: 'state_media', bias: 'left', factual: 'very_low', note: 'Iranian state-run media' },
};

// === Bot Detection Heuristics ===
function botLikelihoodScore(accountData) {
  if (!accountData) return null;
  
  let score = 0;
  
  // Username patterns
  if (accountData.username) {
    if (/\d{5,}/.test(accountData.username)) score += 20;
    if (/^[a-z]+\d+[a-z]*$/i.test(accountData.username)) score += 10;
    if (accountData.username.length > 15) score += 5;
  }
  
  // Posting frequency (posts per day)
  if (accountData.postsPerDay) {
    if (accountData.postsPerDay > 50) score += 30;
    else if (accountData.postsPerDay > 20) score += 15;
  }
  
  // Follower-following ratio
  if (accountData.followers && accountData.following) {
    const ratio = accountData.following / Math.max(1, accountData.followers);
    if (ratio > 10) score += 20;
    if (accountData.followers < 10 && accountData.following > 500) score += 25;
  }
  
  // Account age
  if (accountData.accountAgeDays !== undefined) {
    if (accountData.accountAgeDays < 30) score += 20;
    else if (accountData.accountAgeDays < 90) score += 10;
  }
  
  // Content patterns
  if (accountData.retweetRatio && accountData.retweetRatio > 0.9) score += 15;
  if (accountData.hasDefaultAvatar) score += 15;
  if (accountData.noBio) score += 10;
  
  return Math.min(100, score);
}

// === Main Source Credibility Function ===
export function checkSourceCredibility(input) {
  const result = {
    found: false,
    score: null, // 0-100
    name: null,
    type: null,
    bias: null,
    factual: null,
    note: null,
    botScore: null,
    label: '',
    color: '',
    explanation: '',
  };
  
  if (!input || input.trim().length === 0) return result;
  
  // Try to extract domain from URL
  let domain = input.trim().toLowerCase();
  try {
    const url = new URL(domain.startsWith('http') ? domain : `https://${domain}`);
    domain = url.hostname.replace(/^www\./, '');
  } catch {
    domain = domain.replace(/^www\./, '').replace(/\/.*$/, '');
  }
  
  // Look up in database
  const source = SOURCES[domain];
  if (source) {
    result.found = true;
    result.score = source.score;
    result.name = source.name;
    result.type = source.type;
    result.bias = source.bias;
    result.factual = source.factual;
    result.note = source.note || null;
  } else {
    // Heuristic scoring for unknown sources
    result.score = heuristicScore(domain);
    result.name = domain;
    result.type = 'unknown';
    result.bias = 'unknown';
    result.factual = 'unknown';
  }
  
  // Generate label and color
  if (result.score >= 85) {
    result.label = 'Very High Credibility';
    result.color = '#10b981';
  } else if (result.score >= 70) {
    result.label = 'High Credibility';
    result.color = '#22d3ee';
  } else if (result.score >= 50) {
    result.label = 'Mixed Credibility';
    result.color = '#f59e0b';
  } else if (result.score >= 25) {
    result.label = 'Low Credibility';
    result.color = '#f97316';
  } else {
    result.label = 'Very Low Credibility';
    result.color = '#ef4444';
  }
  
  // Generate explanation
  const parts = [];
  if (result.found) {
    parts.push(`${result.name} has a credibility score of ${result.score}/100.`);
    if (result.bias && result.bias !== 'center') {
      parts.push(`Political leaning: ${result.bias}.`);
    }
    if (result.factual) {
      parts.push(`Factual reporting record: ${result.factual.replace(/_/g, ' ')}.`);
    }
    if (result.note) {
      parts.push(`⚠️ ${result.note}`);
    }
  } else {
    parts.push(`"${domain}" is not in our database. Estimated score based on domain heuristics.`);
  }
  result.explanation = parts.join(' ');
  
  return result;
}

function heuristicScore(domain) {
  let score = 50; // default for unknown
  
  // TLD checks
  if (domain.endsWith('.edu')) score += 15;
  if (domain.endsWith('.gov')) score += 20;
  if (domain.endsWith('.org')) score += 5;
  if (domain.endsWith('.io') || domain.endsWith('.xyz') || domain.endsWith('.biz')) score -= 10;
  
  // Suspicious patterns
  if (domain.includes('news24') || domain.includes('daily') || domain.includes('patriot')) score -= 15;
  if (domain.includes('truth') || domain.includes('freedom') || domain.includes('liberty')) score -= 10;
  if (domain.includes('real') && domain.includes('news')) score -= 15;
  if (domain.length > 30) score -= 10;
  if (/\d{3,}/.test(domain)) score -= 10;
  
  return Math.max(10, Math.min(70, score));
}

// Lookup by name (fuzzy)
export function searchSource(query) {
  const q = query.toLowerCase().replace(/[\s._-]+/g, '');
  const results = [];
  
  Object.entries(SOURCES).forEach(([domain, source]) => {
    const nameMatch = source.name.toLowerCase().replace(/[\s._-]+/g, '');
    const domainClean = domain.replace(/\.com|\.org|\.co\.uk/g, '');
    
    if (nameMatch.includes(q) || domainClean.includes(q) || q.includes(domainClean)) {
      results.push({ domain, ...source });
    }
  });
  
  return results.sort((a, b) => b.score - a.score);
}

export function getSourceDatabase() {
  return SOURCES;
}

export { botLikelihoodScore };
