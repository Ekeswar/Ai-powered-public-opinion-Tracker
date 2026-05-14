/* ============================================
   OPINION TRACKER — Public Opinions Fetcher
   Fetches real public opinions from Reddit
   ============================================ */

const PublicOpinions = (() => {
  let container;
  const CORS_PROXIES = [
    'https://api.allorigins.win/raw?url=',
    'https://corsproxy.io/?url=',
  ];
  let currentProxy = 0;

  function init(el) {
    container = el;
    render();
  }

  function render() {
    container.innerHTML = `
      <div class="container">
        <div class="section">
          <div class="glass-card animate-fade-in-up" style="max-width: 900px; margin: 0 auto;">
            <h3 class="section-title">🌐 Public Opinion Tracker</h3>
            <p class="section-subtitle">Search any topic to fetch and analyze real public opinions from across the internet</p>

            <div class="input-group">
              <label class="input-label" for="public-topic">Search Topic</label>
              <div style="display: flex; gap: var(--space-sm);">
                <input type="text" id="public-topic" class="text-input" style="flex:1;"
                  placeholder="e.g. electric vehicles, remote work, AI in education..."
                  onkeydown="if(event.key==='Enter') PublicOpinions.search()" />
                <button class="btn btn-primary" onclick="PublicOpinions.search()" id="public-search-btn">
                  <span>🔍</span> Search
                </button>
              </div>
            </div>

            <div style="display: flex; gap: var(--space-sm); flex-wrap: wrap; margin-top: var(--space-md);">
              <span style="font-size: var(--text-sm); color: var(--text-muted); margin-right: var(--space-sm);">Trending:</span>
              <button class="btn btn-secondary btn-sm" onclick="PublicOpinions.quickSearch('artificial intelligence')">AI</button>
              <button class="btn btn-secondary btn-sm" onclick="PublicOpinions.quickSearch('climate change')">Climate Change</button>
              <button class="btn btn-secondary btn-sm" onclick="PublicOpinions.quickSearch('electric vehicles')">EVs</button>
              <button class="btn btn-secondary btn-sm" onclick="PublicOpinions.quickSearch('remote work')">Remote Work</button>
              <button class="btn btn-secondary btn-sm" onclick="PublicOpinions.quickSearch('cryptocurrency')">Crypto</button>
              <button class="btn btn-secondary btn-sm" onclick="PublicOpinions.quickSearch('social media')">Social Media</button>
            </div>
          </div>

          <div id="public-loading" style="display:none; text-align:center; padding: var(--space-2xl);">
            <div class="loading-dots" style="justify-content:center;margin-bottom:var(--space-md);">
              <span></span><span></span><span></span>
            </div>
            <p style="color:var(--text-secondary);" id="public-loading-text">Fetching public opinions...</p>
          </div>

          <div id="public-result"></div>
        </div>
      </div>
    `;
  }

  function quickSearch(topic) {
    document.getElementById('public-topic').value = topic;
    search();
  }

  async function search() {
    const input = document.getElementById('public-topic');
    const topic = input.value.trim();
    if (!topic) {
      input.style.borderColor = 'var(--negative)';
      setTimeout(() => input.style.borderColor = '', 1500);
      return;
    }

    const btn = document.getElementById('public-search-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="loading-dots"><span></span><span></span><span></span></span>';

    document.getElementById('public-loading').style.display = 'block';
    document.getElementById('public-result').innerHTML = '';

    try {
      const opinions = await fetchOpinions(topic);

      if (opinions.length === 0) {
        document.getElementById('public-result').innerHTML = `
          <div class="empty-state animate-fade-in-up" style="margin-top: var(--space-xl);">
            <div class="empty-state-icon">🔍</div>
            <h3>No opinions found</h3>
            <p>Try a different or broader search term</p>
          </div>`;
        return;
      }

      // Run sentiment analysis on all opinions
      const texts = opinions.map(o => o.text);
      const analysis = SentimentEngine.analyzeBulk(texts);

      // Merge opinion metadata with analysis
      analysis.results.forEach((r, i) => {
        r.source = opinions[i].source;
        r.url = opinions[i].url;
        r.author = opinions[i].author;
        r.upvotes = opinions[i].upvotes;
        r.timestamp = opinions[i].timestamp;
      });

      // Save to history
      Storage.saveAnalysis('bulk', {
        topic: topic,
        source: 'Public',
        opinions: texts,
        results: analysis.results,
        aggregate: analysis.aggregate,
      });

      showResults(topic, analysis, opinions.length);

    } catch (err) {
      console.error('Fetch error:', err);
      document.getElementById('public-result').innerHTML = `
        <div class="empty-state animate-fade-in-up" style="margin-top: var(--space-xl);">
          <div class="empty-state-icon">⚠️</div>
          <h3>Could not fetch opinions</h3>
          <p style="color:var(--text-muted);">Network error or rate limit reached. Please try again in a moment.</p>
        </div>`;
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<span>🔍</span> Search';
      document.getElementById('public-loading').style.display = 'none';
    }
  }

  async function fetchOpinions(topic) {
    const query = encodeURIComponent(topic);

    // Strategy 1: Try Netlify serverless function (works on deployed site)
    try {
      document.getElementById('public-loading-text').textContent = 'Fetching public opinions...';
      const funcResp = await fetch(`/.netlify/functions/reddit-search?topic=${query}`);
      if (funcResp.ok) {
        const data = await funcResp.json();
        if (data.opinions && data.opinions.length > 0) {
          document.getElementById('public-loading-text').textContent = `Found ${data.total} opinions, analyzing...`;
          return data.opinions;
        }
      }
    } catch (e) {
      console.warn('Serverless function not available, trying proxies...', e);
    }

    // Strategy 2: Try Hacker News directly (has CORS support!)
    try {
      document.getElementById('public-loading-text').textContent = 'Searching Hacker News...';
      const hnUrl = `https://hn.algolia.com/api/v1/search?query=${query}&tags=story&hitsPerPage=40`;
      const hnResp = await fetch(hnUrl);
      if (hnResp.ok) {
        const hnData = await hnResp.json();
        if (hnData.hits && hnData.hits.length > 0) {
          const opinions = hnData.hits
            .filter(h => h.title && h.title.length > 10)
            .map(h => ({
              text: h.title,
              source: 'Hacker News',
              author: h.author || 'anonymous',
              upvotes: h.points || 0,
              url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
              timestamp: h.created_at,
            }));
          if (opinions.length > 0) return opinions;
        }
      }
    } catch (e) {
      console.warn('HN direct fetch failed', e);
    }

    // Strategy 3: Try CORS proxies for Reddit
    const redditUrl = `https://www.reddit.com/search.json?q=${query}&sort=relevance&limit=50&t=month`;
    for (let i = 0; i < CORS_PROXIES.length; i++) {
      try {
        document.getElementById('public-loading-text').textContent = 'Connecting via proxy...';
        const proxyUrl = CORS_PROXIES[(currentProxy + i) % CORS_PROXIES.length] + encodeURIComponent(redditUrl);
        const resp = await fetch(proxyUrl, { headers: { 'Accept': 'application/json' } });
        if (resp.ok) {
          const data = JSON.parse(await resp.text());
          if (data && data.data && data.data.children) {
            return extractRedditOpinions(data);
          }
        }
      } catch (e) {
        console.warn('Proxy failed', e);
      }
    }

    return [];
  }

  function extractRedditOpinions(data) {
    const opinions = [];
    for (const child of data.data.children) {
      const post = child.data;
      if (!post) continue;
      if (post.title && post.title.length > 15) {
        opinions.push({
          text: cleanText(post.title),
          source: `r/${post.subreddit}`,
          url: `https://reddit.com${post.permalink}`,
          author: post.author || 'anonymous',
          upvotes: post.ups || 0,
          timestamp: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : null,
        });
      }
      if (post.selftext && post.selftext.length > 20 && post.selftext.length < 2000) {
        const sentences = post.selftext.replace(/\n+/g, '. ').split(/[.!?]+/)
          .map(s => s.trim()).filter(s => s.length > 15 && s.length < 300);
        for (const sentence of sentences.slice(0, 3)) {
          opinions.push({
            text: cleanText(sentence),
            source: `r/${post.subreddit}`,
            url: `https://reddit.com${post.permalink}`,
            author: post.author || 'anonymous',
            upvotes: post.ups || 0,
            timestamp: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : null,
          });
        }
      }
    }
    return opinions.slice(0, 80);
  }

  function cleanText(text) {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\[.*?\]\(.*?\)/g, '') // Remove markdown links
      .replace(/https?:\/\/\S+/g, '') // Remove URLs
      .replace(/\s+/g, ' ')
      .trim();
  }

  function showResults(topic, analysis, fetchedCount) {
    const el = document.getElementById('public-result');
    const agg = analysis.aggregate;
    const total = agg.total || 1;
    const posP = Math.round((agg.positive / total) * 100);
    const negP = Math.round((agg.negative / total) * 100);
    const neuP = 100 - posP - negP;
    const circ = 2 * Math.PI * 80;
    const posL = (agg.positive / total) * circ;
    const negL = (agg.negative / total) * circ;
    const neuL = circ - posL - negL;
    const dom = agg.positive >= agg.negative && agg.positive >= agg.neutral ? 'positive' :
                agg.negative >= agg.positive && agg.negative >= agg.neutral ? 'negative' : 'neutral';
    const domE = dom === 'positive' ? '😊' : dom === 'negative' ? '😞' : '😐';
    const domLabel = dom === 'positive' ? 'Mostly Positive' : dom === 'negative' ? 'Mostly Negative' : 'Mixed/Neutral';
    const maxPC = agg.topPositiveKeywords.length > 0 ? agg.topPositiveKeywords[0].count : 1;
    const maxNC = agg.topNegativeKeywords.length > 0 ? agg.topNegativeKeywords[0].count : 1;

    let html = `<div style="max-width:900px;margin:var(--space-xl) auto 0;">`;

    // Topic header
    html += `<div class="glass-card-static animate-fade-in-up" style="text-align:center;margin-bottom:var(--space-xl);border-left:3px solid var(--accent-primary);">
      <div style="font-size:var(--text-sm);color:var(--text-muted);margin-bottom:var(--space-sm);">Public Opinion Analysis for</div>
      <h2 style="margin-bottom:var(--space-sm);">"${topic}"</h2>
      <div style="display:flex;gap:var(--space-md);justify-content:center;align-items:center;flex-wrap:wrap;">
        <span class="sentiment-badge ${dom}" style="font-size:var(--text-sm);">${domE} ${domLabel}</span>
        <span style="font-size:var(--text-sm);color:var(--text-muted);">📡 ${agg.total} opinions from Reddit</span>
      </div>
    </div>`;

    // Stats
    html += `<div class="stats-grid card-enter-stagger" style="margin-bottom:var(--space-xl);">
      <div class="stat-card animate-fade-in-up"><div class="stat-value" style="color:var(--accent-secondary);">${agg.total}</div><div class="stat-label">Opinions Found</div></div>
      <div class="stat-card animate-fade-in-up delay-1"><div class="stat-value" style="color:var(--positive);">${agg.positive}</div><div class="stat-label">Positive</div></div>
      <div class="stat-card animate-fade-in-up delay-2"><div class="stat-value" style="color:var(--negative);">${agg.negative}</div><div class="stat-label">Negative</div></div>
      <div class="stat-card animate-fade-in-up delay-3"><div class="stat-value" style="color:var(--neutral);">${agg.neutral}</div><div class="stat-label">Neutral</div></div>
    </div>`;

    // Donut chart
    html += `<div class="glass-card-static animate-fade-in-up delay-2" style="margin-bottom:var(--space-xl);">
      <h4 style="margin-bottom:var(--space-lg);">Public Sentiment Distribution</h4>
      <div class="chart-container">
        <div class="donut-chart">
          <svg viewBox="0 0 180 180">
            <circle cx="90" cy="90" r="80" fill="none" stroke="var(--bg-tertiary)" stroke-width="20"></circle>
            ${agg.positive > 0 ? `<circle cx="90" cy="90" r="80" fill="none" stroke="var(--positive)" stroke-width="20" stroke-dasharray="${posL} ${circ - posL}" stroke-dashoffset="0"></circle>` : ''}
            ${agg.negative > 0 ? `<circle cx="90" cy="90" r="80" fill="none" stroke="var(--negative)" stroke-width="20" stroke-dasharray="${negL} ${circ - negL}" stroke-dashoffset="${-posL}"></circle>` : ''}
            ${agg.neutral > 0 ? `<circle cx="90" cy="90" r="80" fill="none" stroke="var(--neutral)" stroke-width="20" stroke-dasharray="${neuL} ${circ - neuL}" stroke-dashoffset="${-(posL + negL)}"></circle>` : ''}
          </svg>
          <div class="donut-center"><div style="font-size:28px;">${domE}</div><div class="donut-center-label">${posP}% Positive</div></div>
        </div>
        <div class="chart-legend">
          <div class="legend-item"><span class="legend-dot positive"></span><span class="legend-text">Positive<span class="legend-count">${posP}% (${agg.positive})</span></span></div>
          <div class="legend-item"><span class="legend-dot negative"></span><span class="legend-text">Negative<span class="legend-count">${negP}% (${agg.negative})</span></span></div>
          <div class="legend-item"><span class="legend-dot neutral"></span><span class="legend-text">Neutral<span class="legend-count">${neuP}% (${agg.neutral})</span></span></div>
          <div style="margin-top:var(--space-md);padding-top:var(--space-md);border-top:1px solid var(--border-subtle);">
            <div style="font-size:var(--text-sm);color:var(--text-muted);margin-bottom:4px;">Overall Score</div>
            <div style="font-family:var(--font-heading);font-size:var(--text-2xl);font-weight:800;color:${agg.averageScore >= 0 ? 'var(--positive)' : 'var(--negative)'};">
              ${agg.averageScore >= 0 ? '+' : ''}${(agg.averageScore * 100).toFixed(0)}
            </div>
          </div>
        </div>
      </div>
    </div>`;

    // Keywords
    if (agg.topPositiveKeywords.length > 0 || agg.topNegativeKeywords.length > 0) {
      html += `<div class="glass-card-static animate-fade-in-up delay-3" style="margin-bottom:var(--space-xl);">
        <h4 style="margin-bottom:var(--space-lg);">What People Are Saying</h4>
        <div class="top-keywords">
          <div class="keyword-column"><h4><span style="color:var(--positive);">👍</span> Positive Themes</h4>
            ${agg.topPositiveKeywords.map(k => `<div class="keyword-bar-item"><span class="keyword-bar-label">${k.word}</span><div class="keyword-bar"><div class="keyword-bar-fill positive" style="width:${(k.count / maxPC) * 100}%;"></div></div><span class="keyword-bar-count">${k.count}</span></div>`).join('')}
          </div>
          <div class="keyword-column"><h4><span style="color:var(--negative);">👎</span> Negative Themes</h4>
            ${agg.topNegativeKeywords.map(k => `<div class="keyword-bar-item"><span class="keyword-bar-label">${k.word}</span><div class="keyword-bar"><div class="keyword-bar-fill negative" style="width:${(k.count / maxNC) * 100}%;"></div></div><span class="keyword-bar-count">${k.count}</span></div>`).join('')}
          </div>
        </div>
      </div>`;
    }

    // Highlights
    html += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-lg);margin-bottom:var(--space-xl);">`;
    if (agg.mostPositive) {
      html += `<div class="glass-card-static animate-fade-in-up delay-4" style="border-left:3px solid var(--positive);">
        <div style="font-size:var(--text-sm);color:var(--positive);font-weight:600;margin-bottom:var(--space-sm);">😊 Most Positive Opinion</div>
        <p style="font-size:var(--text-sm);color:var(--text-secondary);line-height:1.5;">"${agg.mostPositive.text}"</p>
        <div style="margin-top:var(--space-sm);display:flex;gap:var(--space-sm);align-items:center;">
          <span class="sentiment-badge positive" style="font-size:var(--text-xs);">Score: ${(agg.mostPositive.normalizedScore * 100).toFixed(0)}</span>
          ${agg.mostPositive.source ? `<span style="font-size:var(--text-xs);color:var(--text-muted);">from ${agg.mostPositive.source}</span>` : ''}
        </div>
      </div>`;
    } else html += '<div></div>';
    if (agg.mostNegative && agg.mostNegative.normalizedScore < 0) {
      html += `<div class="glass-card-static animate-fade-in-up delay-5" style="border-left:3px solid var(--negative);">
        <div style="font-size:var(--text-sm);color:var(--negative);font-weight:600;margin-bottom:var(--space-sm);">😞 Most Negative Opinion</div>
        <p style="font-size:var(--text-sm);color:var(--text-secondary);line-height:1.5;">"${agg.mostNegative.text}"</p>
        <div style="margin-top:var(--space-sm);display:flex;gap:var(--space-sm);align-items:center;">
          <span class="sentiment-badge negative" style="font-size:var(--text-xs);">Score: ${(agg.mostNegative.normalizedScore * 100).toFixed(0)}</span>
          ${agg.mostNegative.source ? `<span style="font-size:var(--text-xs);color:var(--text-muted);">from ${agg.mostNegative.source}</span>` : ''}
        </div>
      </div>`;
    } else html += '<div></div>';
    html += `</div>`;

    // Opinion cards (top 30)
    const topResults = analysis.results.slice(0, 30);
    html += `<div class="glass-card-static animate-fade-in-up delay-5">
      <h4 style="margin-bottom:var(--space-lg);">Public Opinions (${agg.total} found)</h4>
      <div style="display:flex;flex-direction:column;gap:var(--space-sm);max-height:500px;overflow-y:auto;">`;
    topResults.forEach((r, i) => {
      const emoji = r.sentiment === 'positive' ? '👍' : r.sentiment === 'negative' ? '👎' : '😐';
      const sColor = r.sentiment;
      html += `<div style="display:flex;align-items:flex-start;gap:var(--space-sm);padding:var(--space-md);border-radius:var(--radius-sm);background:var(--bg-card);border:1px solid var(--border-subtle);">
        <span class="sentiment-badge ${sColor}" style="font-size:var(--text-xs);padding:2px 8px;flex-shrink:0;">${emoji}</span>
        <div style="flex:1;min-width:0;">
          <p style="font-size:var(--text-sm);color:var(--text-secondary);line-height:1.4;margin-bottom:4px;">${r.text}</p>
          <div style="display:flex;gap:var(--space-md);font-size:var(--text-xs);color:var(--text-muted);">
            ${r.source ? `<span>📍 ${r.source}</span>` : ''}
            ${r.author ? `<span>👤 u/${r.author}</span>` : ''}
            ${r.upvotes ? `<span>⬆️ ${r.upvotes}</span>` : ''}
          </div>
        </div>
        ${r.url ? `<a href="${r.url}" target="_blank" rel="noopener" style="flex-shrink:0;font-size:var(--text-xs);color:var(--accent-secondary);">Open ↗</a>` : ''}
      </div>`;
    });
    html += `</div></div></div>`;
    el.innerHTML = html;
  }

  return { init, search, quickSearch };
})();
