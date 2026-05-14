// Netlify serverless function to fetch public opinions
// Uses multiple data sources for reliability

const https = require('https');

function httpsGet(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const opts = {
      headers: {
        'User-Agent': 'OpinionPulse/1.0',
        'Accept': 'application/json',
        ...headers,
      },
      timeout: 8000,
    };

    const req = https.get(url, opts, (res) => {
      // Handle redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        httpsGet(res.headers.location, headers).then(resolve).catch(reject);
        return;
      }

      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            resolve(JSON.parse(body));
          } catch (e) {
            reject(new Error('Invalid JSON response'));
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

async function fetchFromReddit(query) {
  const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&sort=relevance&limit=50&t=year&raw_json=1`;
  try {
    const data = await httpsGet(url);
    if (!data || !data.data || !data.data.children) return [];

    const opinions = [];
    for (const child of data.data.children) {
      const post = child.data;
      if (!post || !post.title) continue;

      if (post.title.length > 15) {
        opinions.push({
          text: post.title,
          source: `r/${post.subreddit}`,
          author: post.author || 'anonymous',
          upvotes: post.ups || 0,
          url: `https://reddit.com${post.permalink}`,
          timestamp: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : null,
        });
      }

      if (post.selftext && post.selftext.length > 20 && post.selftext.length < 2000) {
        const sentences = post.selftext.replace(/\n+/g, '. ').split(/[.!?]+/)
          .map(s => s.trim()).filter(s => s.length > 15 && s.length < 300);
        for (const sentence of sentences.slice(0, 2)) {
          opinions.push({
            text: sentence,
            source: `r/${post.subreddit}`,
            author: post.author || 'anonymous',
            upvotes: post.ups || 0,
            url: `https://reddit.com${post.permalink}`,
            timestamp: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : null,
          });
        }
      }
    }
    return opinions;
  } catch (e) {
    console.log('Reddit fetch failed:', e.message);
    return [];
  }
}

async function fetchFromGNews(query) {
  // GNews free API - no key needed for basic search
  const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(query)}&lang=en&max=30&apikey=demo`;
  try {
    const data = await httpsGet(url);
    if (!data || !data.articles) return [];
    return data.articles.map(a => ({
      text: `${a.title}. ${a.description || ''}`.trim(),
      source: a.source?.name || 'News',
      author: a.source?.name || 'unknown',
      upvotes: 0,
      url: a.url,
      timestamp: a.publishedAt,
    })).filter(o => o.text.length > 20);
  } catch (e) {
    console.log('GNews fetch failed:', e.message);
    return [];
  }
}

async function fetchFromHackerNews(query) {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=30`;
  try {
    const data = await httpsGet(url);
    if (!data || !data.hits) return [];
    return data.hits.map(h => ({
      text: h.title,
      source: 'Hacker News',
      author: h.author || 'anonymous',
      upvotes: h.points || 0,
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      timestamp: h.created_at,
    })).filter(o => o.text && o.text.length > 10);
  } catch (e) {
    console.log('HN fetch failed:', e.message);
    return [];
  }
}

exports.handler = async function(event) {
  const topic = event.queryStringParameters?.topic;

  if (!topic) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Missing topic parameter' }),
    };
  }

  try {
    // Fetch from multiple sources in parallel
    const [redditOpinions, hnOpinions] = await Promise.all([
      fetchFromReddit(topic),
      fetchFromHackerNews(topic),
    ]);

    const allOpinions = [...redditOpinions, ...hnOpinions].slice(0, 100);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=300',
      },
      body: JSON.stringify({
        opinions: allOpinions,
        sources: {
          reddit: redditOpinions.length,
          hackernews: hnOpinions.length,
        },
        total: allOpinions.length,
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: error.message }),
    };
  }
};
