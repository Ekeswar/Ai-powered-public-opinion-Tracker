/* ============================================
   OPINION TRACKER — Bulk Opinion Tracker
   ============================================ */

const Bulk = (() => {
  let container;

  function init(el) {
    container = el;
    render();
  }

  function render() {
    container.innerHTML = `
      <div class="container">
        <div class="section">
          <div class="glass-card animate-fade-in-up" style="max-width: 900px; margin: 0 auto;">
            <h3 class="section-title">📊 Bulk Opinion Tracker</h3>
            <p class="section-subtitle">Analyze many opinions at once — paste them one per line</p>
            <div class="input-group">
              <label class="input-label" for="bulk-input">Opinions (one per line)</label>
              <textarea id="bulk-input" class="text-input" rows="8"
                placeholder="Paste your opinions here, one per line..."></textarea>
            </div>
            <div style="display: flex; gap: var(--space-md); align-items: center; flex-wrap: wrap;">
              <button class="btn btn-primary" onclick="Bulk.analyzeAll()"><span>⚡</span> Analyze All</button>
              <button class="btn btn-secondary btn-sm" onclick="Bulk.loadSample()">Load Sample Data</button>
              <span id="bulk-count" style="font-size: var(--text-sm); color: var(--text-muted);"></span>
            </div>
          </div>
          <div id="bulk-result"></div>
        </div>
      </div>
    `;
    const input = document.getElementById('bulk-input');
    input.addEventListener('input', () => {
      const lines = input.value.split('\n').filter(l => l.trim()).length;
      document.getElementById('bulk-count').textContent = lines > 0 ? `${lines} opinion${lines > 1 ? 's' : ''} detected` : '';
    });
  }

  function loadSample() {
    const samples = [
      "This product is absolutely amazing, best purchase ever!",
      "Terrible quality, broke after just two days",
      "Great value for the money, highly recommend",
      "The customer service was horrible and unhelpful",
      "I love the design, it's beautiful and elegant",
      "Not impressed at all, very disappointing",
      "Fantastic features and incredibly easy to use",
      "The worst product I've ever bought, total waste",
      "Really good quality and fast shipping",
      "Average product, nothing special",
      "Exceeded my expectations, simply outstanding!",
      "Poor packaging, arrived damaged",
      "Very satisfied, will buy again",
      "Mediocre at best, better alternatives exist",
      "The innovation is remarkable and revolutionary",
      "Frustrating to set up and confusing instructions",
    ];
    document.getElementById('bulk-input').value = samples.join('\n');
    document.getElementById('bulk-count').textContent = `${samples.length} opinions detected`;
  }

  function analyzeAll() {
    const input = document.getElementById('bulk-input');
    const lines = input.value.split('\n').filter(l => l.trim());
    if (lines.length === 0) {
      input.style.borderColor = 'var(--negative)';
      setTimeout(() => input.style.borderColor = '', 1500);
      return;
    }
    const analysis = SentimentEngine.analyzeBulk(lines);
    Storage.saveAnalysis('bulk', { opinions: lines, results: analysis.results, aggregate: analysis.aggregate });
    showResults(analysis);
  }

  function showResults(analysis) {
    const el = document.getElementById('bulk-result');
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
    const maxPC = agg.topPositiveKeywords.length > 0 ? agg.topPositiveKeywords[0].count : 1;
    const maxNC = agg.topNegativeKeywords.length > 0 ? agg.topNegativeKeywords[0].count : 1;

    let html = `<div style="max-width:900px;margin:var(--space-xl) auto 0;">`;
    // Stats
    html += `<div class="stats-grid card-enter-stagger" style="margin-bottom:var(--space-xl);">
      <div class="stat-card animate-fade-in-up"><div class="stat-value" style="color:var(--accent-secondary);">${agg.total}</div><div class="stat-label">Total</div></div>
      <div class="stat-card animate-fade-in-up delay-1"><div class="stat-value" style="color:var(--positive);">${agg.positive}</div><div class="stat-label">Positive</div></div>
      <div class="stat-card animate-fade-in-up delay-2"><div class="stat-value" style="color:var(--negative);">${agg.negative}</div><div class="stat-label">Negative</div></div>
      <div class="stat-card animate-fade-in-up delay-3"><div class="stat-value" style="color:var(--neutral);">${agg.neutral}</div><div class="stat-label">Neutral</div></div>
    </div>`;

    // Donut chart
    html += `<div class="glass-card-static animate-fade-in-up delay-2" style="margin-bottom:var(--space-xl);">
      <h4 style="margin-bottom:var(--space-lg);">Sentiment Distribution</h4>
      <div class="chart-container">
        <div class="donut-chart">
          <svg viewBox="0 0 180 180">
            <circle cx="90" cy="90" r="80" fill="none" stroke="var(--bg-tertiary)" stroke-width="20"></circle>
            ${agg.positive > 0 ? `<circle cx="90" cy="90" r="80" fill="none" stroke="var(--positive)" stroke-width="20" stroke-dasharray="${posL} ${circ - posL}" stroke-dashoffset="0"></circle>` : ''}
            ${agg.negative > 0 ? `<circle cx="90" cy="90" r="80" fill="none" stroke="var(--negative)" stroke-width="20" stroke-dasharray="${negL} ${circ - negL}" stroke-dashoffset="${-posL}"></circle>` : ''}
            ${agg.neutral > 0 ? `<circle cx="90" cy="90" r="80" fill="none" stroke="var(--neutral)" stroke-width="20" stroke-dasharray="${neuL} ${circ - neuL}" stroke-dashoffset="${-(posL + negL)}"></circle>` : ''}
          </svg>
          <div class="donut-center"><div style="font-size:28px;">${domE}</div><div class="donut-center-label">Dominant</div></div>
        </div>
        <div class="chart-legend">
          <div class="legend-item"><span class="legend-dot positive"></span><span class="legend-text">Positive<span class="legend-count">${posP}% (${agg.positive})</span></span></div>
          <div class="legend-item"><span class="legend-dot negative"></span><span class="legend-text">Negative<span class="legend-count">${negP}% (${agg.negative})</span></span></div>
          <div class="legend-item"><span class="legend-dot neutral"></span><span class="legend-text">Neutral<span class="legend-count">${neuP}% (${agg.neutral})</span></span></div>
          <div style="margin-top:var(--space-md);padding-top:var(--space-md);border-top:1px solid var(--border-subtle);">
            <div style="font-size:var(--text-sm);color:var(--text-muted);margin-bottom:4px;">Avg Score</div>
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
        <h4 style="margin-bottom:var(--space-lg);">Top Keywords</h4>
        <div class="top-keywords">
          <div class="keyword-column"><h4><span style="color:var(--positive);">↑</span> Positive Words</h4>
            ${agg.topPositiveKeywords.map(k => `<div class="keyword-bar-item"><span class="keyword-bar-label">${k.word}</span><div class="keyword-bar"><div class="keyword-bar-fill positive" style="width:${(k.count / maxPC) * 100}%;"></div></div><span class="keyword-bar-count">${k.count}</span></div>`).join('')}
          </div>
          <div class="keyword-column"><h4><span style="color:var(--negative);">↓</span> Negative Words</h4>
            ${agg.topNegativeKeywords.map(k => `<div class="keyword-bar-item"><span class="keyword-bar-label">${k.word}</span><div class="keyword-bar"><div class="keyword-bar-fill negative" style="width:${(k.count / maxNC) * 100}%;"></div></div><span class="keyword-bar-count">${k.count}</span></div>`).join('')}
          </div>
        </div>
      </div>`;
    }

    // Highlights
    html += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-lg);margin-bottom:var(--space-xl);">`;
    if (agg.mostPositive) {
      html += `<div class="glass-card-static animate-fade-in-up delay-4" style="border-left:3px solid var(--positive);">
        <div style="font-size:var(--text-sm);color:var(--positive);font-weight:600;margin-bottom:var(--space-sm);">😊 Most Positive</div>
        <p style="font-size:var(--text-sm);color:var(--text-secondary);">"${agg.mostPositive.text}"</p>
        <span class="sentiment-badge positive" style="font-size:var(--text-xs);margin-top:var(--space-sm);display:inline-flex;">Score: ${(agg.mostPositive.normalizedScore * 100).toFixed(0)}</span>
      </div>`;
    } else html += '<div></div>';
    if (agg.mostNegative && agg.mostNegative.normalizedScore < 0) {
      html += `<div class="glass-card-static animate-fade-in-up delay-5" style="border-left:3px solid var(--negative);">
        <div style="font-size:var(--text-sm);color:var(--negative);font-weight:600;margin-bottom:var(--space-sm);">😞 Most Negative</div>
        <p style="font-size:var(--text-sm);color:var(--text-secondary);">"${agg.mostNegative.text}"</p>
        <span class="sentiment-badge negative" style="font-size:var(--text-xs);margin-top:var(--space-sm);display:inline-flex;">Score: ${(agg.mostNegative.normalizedScore * 100).toFixed(0)}</span>
      </div>`;
    } else html += '<div></div>';
    html += `</div>`;

    // Table
    html += `<div class="glass-card-static animate-fade-in-up delay-5">
      <h4 style="margin-bottom:var(--space-lg);">All Opinions</h4>
      <div class="table-wrapper"><table class="opinion-table">
        <thead><tr><th>#</th><th>Opinion</th><th>Sentiment</th><th>Score</th><th>Confidence</th></tr></thead>
        <tbody>`;
    analysis.results.forEach((r, i) => {
      const emoji = r.sentiment === 'positive' ? '👍' : r.sentiment === 'negative' ? '👎' : '😐';
      const sColor = r.normalizedScore >= 0 ? 'var(--positive)' : 'var(--negative)';
      html += `<tr><td style="color:var(--text-muted);">${i + 1}</td><td title="${r.text.replace(/"/g, '&quot;')}">${r.text}</td><td><span class="sentiment-badge ${r.sentiment}" style="font-size:var(--text-xs);">${emoji} ${r.sentiment}</span></td><td style="font-weight:600;color:${sColor};">${(r.normalizedScore * 100).toFixed(0)}</td><td style="color:var(--text-secondary);">${r.confidence}%</td></tr>`;
    });
    html += `</tbody></table></div></div></div>`;
    el.innerHTML = html;
  }

  return { init, analyzeAll, loadSample };
})();
