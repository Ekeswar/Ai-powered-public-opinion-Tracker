/* ============================================
   OPINION TRACKER — History Dashboard
   ============================================ */

const History = (() => {
  let container;
  let currentFilter = 'all';
  let currentSearch = '';

  function init(el) {
    container = el;
    render();
  }

  function render() {
    const stats = Storage.getStats();
    const entries = Storage.getHistory({ type: currentFilter === 'all' ? undefined : currentFilter, search: currentSearch });

    let html = `<div class="container"><div class="section">
      <div class="animate-fade-in-up">
        <h3 class="section-title">📜 Analysis History</h3>
        <p class="section-subtitle">Track all your past sentiment analyses</p>
      </div>`;

    // Stats bar
    html += `<div class="stats-grid card-enter-stagger" style="margin-bottom:var(--space-xl);">
      <div class="stat-card animate-fade-in-up"><div class="stat-value" style="color:var(--accent-secondary);">${stats.total}</div><div class="stat-label">Total Analyses</div></div>
      <div class="stat-card animate-fade-in-up delay-1"><div class="stat-value" style="color:var(--positive);">${stats.bySentiment.positive}</div><div class="stat-label">Positive</div></div>
      <div class="stat-card animate-fade-in-up delay-2"><div class="stat-value" style="color:var(--negative);">${stats.bySentiment.negative}</div><div class="stat-label">Negative</div></div>
      <div class="stat-card animate-fade-in-up delay-3"><div class="stat-value" style="color:var(--neutral);">${stats.bySentiment.neutral}</div><div class="stat-label">Neutral</div></div>
    </div>`;

    // Activity mini chart
    if (stats.total > 0) {
      const maxAct = Math.max(...stats.recentActivity.map(a => a.count), 1);
      html += `<div class="glass-card-static animate-fade-in-up delay-2" style="margin-bottom:var(--space-xl);">
        <h4 style="margin-bottom:var(--space-md);font-size:var(--text-base);">Recent Activity (7 days)</h4>
        <div style="display:flex;align-items:flex-end;gap:var(--space-sm);height:80px;">
          ${stats.recentActivity.map(a => `
            <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;">
              <span style="font-size:var(--text-xs);color:var(--text-muted);">${a.count}</span>
              <div style="width:100%;background:var(--accent-gradient);border-radius:var(--radius-sm) var(--radius-sm) 0 0;height:${Math.max(4, (a.count / maxAct) * 60)}px;transition:height 0.5s ease;"></div>
              <span style="font-size:var(--text-xs);color:var(--text-muted);">${a.label}</span>
            </div>
          `).join('')}
        </div>
      </div>`;
    }

    // Filters
    html += `<div class="history-header animate-fade-in-up delay-3">
      <div class="search-input-wrapper">
        <span class="search-icon">🔍</span>
        <input type="text" class="search-input" id="history-search" placeholder="Search opinions..." value="${currentSearch}" oninput="History.onSearch(this.value)" />
      </div>
      <div class="filter-group">
        <button class="filter-btn ${currentFilter === 'all' ? 'active' : ''}" onclick="History.setFilter('all')">All</button>
        <button class="filter-btn ${currentFilter === 'single' ? 'active' : ''}" onclick="History.setFilter('single')">Single</button>
        <button class="filter-btn ${currentFilter === 'versus' ? 'active' : ''}" onclick="History.setFilter('versus')">VS</button>
        <button class="filter-btn ${currentFilter === 'bulk' ? 'active' : ''}" onclick="History.setFilter('bulk')">Bulk</button>
      </div>
      ${stats.total > 0 ? `<button class="btn btn-danger btn-sm" onclick="History.confirmClear()">🗑️ Clear All</button>` : ''}
    </div>`;

    // Entries
    if (entries.length === 0) {
      html += `<div class="empty-state animate-fade-in-up delay-4">
        <div class="empty-state-icon">📭</div>
        <h3>No analyses yet</h3>
        <p>Start analyzing opinions to see your history here</p>
      </div>`;
    } else {
      html += `<div class="history-list card-enter-stagger">`;
      entries.forEach((entry, i) => {
        const date = new Date(entry.timestamp);
        const timeStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const typeIcons = { single: '🔍', versus: '⚔️', bulk: '📊' };
        const typeLabels = { single: 'Single', versus: 'VS Compare', bulk: 'Bulk' };
        let preview = '', badge = '';

        if (entry.type === 'single') {
          preview = entry.data.text || '';
          const s = entry.data.result?.sentiment || 'neutral';
          badge = `<span class="sentiment-badge ${s}" style="font-size:var(--text-xs);">${s}</span>`;
        } else if (entry.type === 'versus') {
          const a = entry.data.topicA?.name || 'Topic A';
          const b = entry.data.topicB?.name || 'Topic B';
          preview = `${a} vs ${b}`;
          badge = `<span class="sentiment-badge neutral" style="font-size:var(--text-xs);">comparison</span>`;
        } else if (entry.type === 'bulk') {
          const t = entry.data.aggregate?.total || 0;
          preview = `${t} opinions analyzed`;
          const dom = (entry.data.aggregate?.positive || 0) >= (entry.data.aggregate?.negative || 0) ? 'positive' : 'negative';
          badge = `<span class="sentiment-badge ${dom}" style="font-size:var(--text-xs);">${dom}</span>`;
        }

        html += `<div class="history-entry" id="he-${entry.id}" onclick="History.toggleEntry('${entry.id}')">
          <div class="history-entry-header">
            <div class="history-meta">
              <span class="history-type-badge">${typeIcons[entry.type]} ${typeLabels[entry.type]}</span>
              ${badge}
            </div>
            <span class="history-date">${timeStr}</span>
          </div>
          <div class="history-preview">${preview}</div>
          <div class="history-detail" id="hd-${entry.id}">${buildDetail(entry)}</div>
        </div>`;
      });
      html += `</div>`;
    }
    html += `</div></div>`;
    container.innerHTML = html;
  }

  function buildDetail(entry) {
    if (entry.type === 'single') {
      const r = entry.data.result;
      if (!r) return '';
      return `<div style="display:flex;gap:var(--space-md);flex-wrap:wrap;">
        <div><strong>Score:</strong> ${(r.normalizedScore * 100).toFixed(0)}</div>
        <div><strong>Confidence:</strong> ${r.confidence}%</div>
        <div><strong>Words:</strong> ${r.wordCount}</div>
      </div>
      ${r.keywords.length > 0 ? `<div style="margin-top:var(--space-sm);"><strong>Keywords:</strong> ${r.keywords.map(k => `<span class="keyword-chip ${k.type}" style="margin:2px;">${k.word}</span>`).join('')}</div>` : ''}
      <p style="margin-top:var(--space-sm);font-size:var(--text-sm);color:var(--text-secondary);font-style:italic;">"${entry.data.text}"</p>`;
    }
    if (entry.type === 'versus') {
      const a = entry.data.topicA, b = entry.data.topicB;
      const sA = a?.analysis?.aggregate?.averageScore || 0;
      const sB = b?.analysis?.aggregate?.averageScore || 0;
      return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-md);">
        <div><strong>${a?.name || 'A'}:</strong> Score ${(sA * 100).toFixed(0)} (${a?.opinions?.length || 0} opinions)</div>
        <div><strong>${b?.name || 'B'}:</strong> Score ${(sB * 100).toFixed(0)} (${b?.opinions?.length || 0} opinions)</div>
      </div>`;
    }
    if (entry.type === 'bulk') {
      const ag = entry.data.aggregate;
      if (!ag) return '';
      return `<div style="display:flex;gap:var(--space-lg);flex-wrap:wrap;">
        <div>👍 Positive: <strong>${ag.positive}</strong></div>
        <div>👎 Negative: <strong>${ag.negative}</strong></div>
        <div>😐 Neutral: <strong>${ag.neutral}</strong></div>
        <div>Avg Score: <strong style="color:${ag.averageScore >= 0 ? 'var(--positive)' : 'var(--negative)'};">${(ag.averageScore * 100).toFixed(0)}</strong></div>
      </div>`;
    }
    return '';
  }

  function toggleEntry(id) {
    const el = document.getElementById('he-' + id);
    if (el) el.classList.toggle('expanded');
  }

  function setFilter(f) {
    currentFilter = f;
    render();
  }

  function onSearch(val) {
    currentSearch = val;
    clearTimeout(History._searchTimeout);
    History._searchTimeout = setTimeout(() => render(), 300);
  }

  function confirmClear() {
    if (confirm('Are you sure you want to clear all history? This cannot be undone.')) {
      Storage.clearHistory();
      render();
    }
  }

  return { init, render, toggleEntry, setFilter, onSearch, confirmClear, _searchTimeout: null };
})();
