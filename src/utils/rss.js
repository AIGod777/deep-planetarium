// ClearView — RSS Feed Parser & Monitor
// Uses public CORS proxies or direct fetch for RSS/Atom feeds

const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://corsproxy.io/?',
];

// === Fetch and Parse RSS Feed ===
export async function fetchFeed(url) {
  let xml = null;
  
  // Try direct fetch first
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res.ok) xml = await res.text();
  } catch (err) {
    console.warn('[ClearView RSS] Direct fetch failed for', url, err.message);
  }

  // Fall back to CORS proxies
  if (!xml) {
    for (const proxy of CORS_PROXIES) {
      try {
        const res = await fetch(proxy + encodeURIComponent(url));
        if (res.ok) {
          xml = await res.text();
          break;
        }
      } catch (err) {
        console.warn('[ClearView RSS] Proxy fetch failed:', proxy, err.message);
      }
    }
  }
  
  if (!xml) throw new Error('Failed to fetch feed');
  
  return parseXML(xml, url);
}

// === Parse RSS/Atom XML ===
function parseXML(xml, sourceUrl) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  
  // Check for RSS
  const rssChannel = doc.querySelector('channel');
  if (rssChannel) return parseRSS(rssChannel, sourceUrl);
  
  // Check for Atom
  const atomFeed = doc.querySelector('feed');
  if (atomFeed) return parseAtom(atomFeed, sourceUrl);
  
  throw new Error('Unrecognized feed format');
}

function parseRSS(channel, sourceUrl) {
  const feed = {
    type: 'rss',
    title: getText(channel, 'title'),
    description: getText(channel, 'description'),
    link: getText(channel, 'link'),
    sourceUrl,
    items: [],
  };
  
  const items = channel.querySelectorAll('item');
  items.forEach(item => {
    feed.items.push({
      title: getText(item, 'title'),
      link: getText(item, 'link') || getText(item, 'guid'),
      description: stripHtml(getText(item, 'description')),
      pubDate: getText(item, 'pubDate'),
      timestamp: new Date(getText(item, 'pubDate')).getTime() || Date.now(),
      author: getText(item, 'dc\\:creator') || getText(item, 'author'),
      categories: Array.from(item.querySelectorAll('category')).map(c => c.textContent),
    });
  });
  
  // Sort by newest first
  feed.items.sort((a, b) => b.timestamp - a.timestamp);
  
  return feed;
}

function parseAtom(feedEl, sourceUrl) {
  const feed = {
    type: 'atom',
    title: getText(feedEl, 'title'),
    description: getText(feedEl, 'subtitle'),
    link: feedEl.querySelector('link[rel="alternate"]')?.getAttribute('href') || '',
    sourceUrl,
    items: [],
  };
  
  const entries = feedEl.querySelectorAll('entry');
  entries.forEach(entry => {
    feed.items.push({
      title: getText(entry, 'title'),
      link: entry.querySelector('link')?.getAttribute('href') || '',
      description: stripHtml(getText(entry, 'summary') || getText(entry, 'content')),
      pubDate: getText(entry, 'published') || getText(entry, 'updated'),
      timestamp: new Date(getText(entry, 'published') || getText(entry, 'updated')).getTime() || Date.now(),
      author: getText(entry, 'author name') || getText(entry, 'author'),
      categories: Array.from(entry.querySelectorAll('category')).map(c => c.getAttribute('term') || c.textContent),
    });
  });
  
  feed.items.sort((a, b) => b.timestamp - a.timestamp);
  return feed;
}

function getText(parent, selector) {
  const el = parent.querySelector(selector);
  return el ? el.textContent.trim() : '';
}

function stripHtml(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent.trim();
}

// === Suggested Feeds ===
export const SUGGESTED_FEEDS = [
  { name: 'Reuters — World', url: 'https://feeds.reuters.com/reuters/worldNews', category: 'News' },
  { name: 'AP News — Top Stories', url: 'https://rsshub.app/apnews/topics/apf-topnews', category: 'News' },
  { name: 'BBC — World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml', category: 'News' },
  { name: 'NPR — News', url: 'https://feeds.npr.org/1001/rss.xml', category: 'News' },
  { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml', category: 'News' },
  { name: 'The Guardian — World', url: 'https://www.theguardian.com/world/rss', category: 'News' },
  { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', category: 'Tech' },
  { name: 'Hacker News', url: 'https://hnrss.org/frontpage', category: 'Tech' },
  { name: 'The Intercept', url: 'https://theintercept.com/feed/?rss', category: 'Investigative' },
  { name: 'ProPublica', url: 'https://www.propublica.org/feeds/propublica/main', category: 'Investigative' },
  { name: 'Snopes', url: 'https://www.snopes.com/feed/', category: 'Fact Check' },
  { name: 'PolitiFact', url: 'https://www.politifact.com/rss/all/', category: 'Fact Check' },
];

// === Feed Monitor (stores subscriptions locally) ===
export class FeedMonitor {
  constructor(store) {
    this.store = store;
    this.feeds = this.loadFeeds();
  }
  
  loadFeeds() {
    const raw = localStorage.getItem('clearview_rss_feeds');
    return raw ? JSON.parse(raw) : [];
  }
  
  saveFeeds() {
    localStorage.setItem('clearview_rss_feeds', JSON.stringify(this.feeds));
  }
  
  addFeed(url, name = '') {
    if (this.feeds.some(f => f.url === url)) return false;
    this.feeds.push({
      url,
      name: name || url,
      addedAt: Date.now(),
      lastChecked: null,
      itemCount: 0,
    });
    this.saveFeeds();
    return true;
  }
  
  removeFeed(url) {
    this.feeds = this.feeds.filter(f => f.url !== url);
    this.saveFeeds();
  }
  
  async refreshFeed(url) {
    const feedEntry = this.feeds.find(f => f.url === url);
    if (!feedEntry) return null;
    
    const feed = await fetchFeed(url);
    feedEntry.name = feed.title || feedEntry.name;
    feedEntry.lastChecked = Date.now();
    feedEntry.itemCount = feed.items.length;
    this.saveFeeds();
    return feed;
  }
  
  async refreshAll() {
    const results = [];
    for (const feed of this.feeds) {
      try {
        const data = await this.refreshFeed(feed.url);
        if (data) results.push(data);
      } catch (err) {
        results.push({ error: err.message, sourceUrl: feed.url, title: feed.name });
      }
    }
    return results;
  }
}
