// ClearView — Platform Content Parsers
// Auto-detect and parse content from different social media platforms

// === Platform Detection ===
export function detectPlatform(text) {
  const lower = text.toLowerCase();
  
  // URL-based detection
  if (/twitter\.com|x\.com|t\.co/i.test(text)) return 'twitter';
  if (/facebook\.com|fb\.com|fb\.me/i.test(text)) return 'facebook';
  if (/instagram\.com|instagr\.am/i.test(text)) return 'instagram';
  if (/tiktok\.com/i.test(text)) return 'tiktok';
  if (/reddit\.com|redd\.it/i.test(text)) return 'reddit';
  if (/youtube\.com|youtu\.be/i.test(text)) return 'youtube';
  
  // Pattern-based detection
  if (/@\w+/.test(text) && /#\w+/.test(text) && text.length <= 280) return 'twitter';
  if (/r\/\w+/i.test(text)) return 'reddit';
  if (/#\w+/.test(text) && text.length < 2200) {
    const hashtagCount = (text.match(/#\w+/g) || []).length;
    if (hashtagCount > 5) return 'instagram';
  }
  
  return 'general';
}

// === Twitter/X Parser ===
export function parseTwitter(text) {
  const result = {
    platform: 'twitter',
    content: text,
    metadata: {},
  };
  
  // Extract mentions
  result.metadata.mentions = (text.match(/@\w+/g) || []).map(m => m.slice(1));
  
  // Extract hashtags
  result.metadata.hashtags = (text.match(/#\w+/g) || []).map(h => h.slice(1));
  
  // Extract URLs
  result.metadata.urls = text.match(/https?:\/\/[^\s]+/g) || [];
  
  // Thread detection
  result.metadata.isThread = /\b(thread|🧵|1\/\d+|\d+\/\d+)\b/i.test(text);
  
  // RT detection
  result.metadata.isRetweet = /^RT @\w+:/i.test(text);
  
  // Quote tweet detection
  result.metadata.isQuoteTweet = result.metadata.urls.some(u => /twitter\.com|x\.com/.test(u));
  
  // Clean content (remove URLs for analysis)
  result.cleanContent = text
    .replace(/https?:\/\/[^\s]+/g, '')
    .replace(/RT @\w+:\s*/i, '')
    .trim();
  
  return result;
}

// === Facebook Parser ===
export function parseFacebook(text) {
  const result = {
    platform: 'facebook',
    content: text,
    metadata: {},
  };
  
  result.metadata.hashtags = (text.match(/#\w+/g) || []).map(h => h.slice(1));
  result.metadata.urls = text.match(/https?:\/\/[^\s]+/g) || [];
  result.metadata.mentions = (text.match(/@\w+/g) || []).map(m => m.slice(1));
  result.metadata.isShared = /shared\s+(a\s+)?(post|link|photo|video)/i.test(text);
  
  result.cleanContent = text
    .replace(/https?:\/\/[^\s]+/g, '')
    .trim();
  
  return result;
}

// === Instagram Parser ===
export function parseInstagram(text) {
  const result = {
    platform: 'instagram',
    content: text,
    metadata: {},
  };
  
  result.metadata.hashtags = (text.match(/#\w+/g) || []).map(h => h.slice(1));
  result.metadata.mentions = (text.match(/@\w+/g) || []).map(m => m.slice(1));
  result.metadata.hashtagCount = result.metadata.hashtags.length;
  result.metadata.isSponsored = /\b(#?ad|#?sponsored|#?partner|paid\s+partnership|#?gifted)\b/i.test(text);
  result.metadata.hasCallToAction = /\b(link\s+in\s+bio|swipe\s+up|tap\s+to|click\s+link|shop\s+now|dm\s+for)\b/i.test(text);
  
  // Remove hashtag block (often at end of Instagram posts)
  const hashtagBlock = text.match(/(?:\s*#\w+){5,}$/);
  result.cleanContent = hashtagBlock
    ? text.slice(0, text.length - hashtagBlock[0].length).trim()
    : text;
  
  return result;
}

// === TikTok Parser ===
export function parseTikTok(text) {
  const result = {
    platform: 'tiktok',
    content: text,
    metadata: {},
  };
  
  result.metadata.hashtags = (text.match(/#\w+/g) || []).map(h => h.slice(1));
  result.metadata.mentions = (text.match(/@\w+/g) || []).map(m => m.slice(1));
  result.metadata.isTrending = result.metadata.hashtags.some(h =>
    /fyp|foryou|foryoupage|viral|trending/i.test(h)
  );
  result.metadata.isSponsored = /\b(#?ad|#?sponsored|#?partner|#?gifted)\b/i.test(text);
  
  result.cleanContent = text
    .replace(/#(fyp|foryou|foryoupage|viral|trending)\b/gi, '')
    .replace(/https?:\/\/[^\s]+/g, '')
    .trim();
  
  return result;
}

// === Reddit Parser ===
export function parseReddit(text) {
  const result = {
    platform: 'reddit',
    content: text,
    metadata: {},
  };
  
  // Extract subreddit references
  result.metadata.subreddits = (text.match(/r\/\w+/g) || []).map(s => s.slice(2));
  
  // Extract user references
  result.metadata.users = (text.match(/u\/\w+/g) || []).map(u => u.slice(2));
  
  result.metadata.urls = text.match(/https?:\/\/[^\s]+/g) || [];
  
  // Detect if it's a crosspost
  result.metadata.isCrosspost = /crosspost|x-post|cross-post/i.test(text);
  
  result.cleanContent = text
    .replace(/https?:\/\/[^\s]+/g, '')
    .trim();
  
  return result;
}

// === YouTube Parser ===
export function parseYouTube(text) {
  const result = {
    platform: 'youtube',
    content: text,
    metadata: {},
  };
  
  result.metadata.hashtags = (text.match(/#\w+/g) || []).map(h => h.slice(1));
  result.metadata.urls = text.match(/https?:\/\/[^\s]+/g) || [];
  result.metadata.timestamps = text.match(/\d{1,2}:\d{2}(:\d{2})?/g) || [];
  result.metadata.isSponsored = /\b(sponsor|sponsored|partner|paid\s+promotion|use\s+code|discount\s+code|promo\s+code)\b/i.test(text);
  result.metadata.hasCallToAction = /\b(subscribe|like|comment|share|bell\s+icon|notification|hit\s+the)\b/i.test(text);
  
  result.cleanContent = text
    .replace(/https?:\/\/[^\s]+/g, '')
    .trim();
  
  return result;
}

// === Unified Parser ===
const parsers = {
  twitter: parseTwitter,
  facebook: parseFacebook,
  instagram: parseInstagram,
  tiktok: parseTikTok,
  reddit: parseReddit,
  youtube: parseYouTube,
};

export function parseContent(text, platform = null) {
  if (!platform) {
    platform = detectPlatform(text);
  }
  
  const parser = parsers[platform];
  if (parser) {
    return parser(text);
  }
  
  return {
    platform: 'general',
    content: text,
    cleanContent: text.replace(/https?:\/\/[^\s]+/g, '').trim(),
    metadata: {
      urls: text.match(/https?:\/\/[^\s]+/g) || [],
      hashtags: (text.match(/#\w+/g) || []).map(h => h.slice(1)),
      mentions: (text.match(/@\w+/g) || []).map(m => m.slice(1)),
    },
  };
}

// Platform display info — Matrix themed
export const PLATFORMS = {
  twitter: { name: 'Twitter / X', icon: '𝕏', color: '#00ff41', abbr: 'TW' },
  facebook: { name: 'Facebook', icon: 'f', color: '#00cc33', abbr: 'FB' },
  instagram: { name: 'Instagram', icon: '📷', color: '#39ff14', abbr: 'IG' },
  tiktok: { name: 'TikTok', icon: '♪', color: '#33ff33', abbr: 'TT' },
  reddit: { name: 'Reddit', icon: '⬆', color: '#00aa22', abbr: 'RD' },
  youtube: { name: 'YouTube', icon: '▶', color: '#00ff41', abbr: 'YT' },
  general: { name: 'General', icon: '📝', color: '#008f11', abbr: 'GN' },
};
