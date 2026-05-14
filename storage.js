/* ============================================
   OPINION TRACKER — Storage Layer
   ============================================ */

const Storage = (() => {
  const STORAGE_KEY = 'opinion_tracker_history';
  const MAX_ENTRIES = 500;

  /**
   * Generate a UUID v4
   */
  function uuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }

  /**
   * Get all history entries
   */
  function getAll() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Storage: Failed to read history', e);
      return [];
    }
  }

  /**
   * Save all entries
   */
  function saveAll(entries) {
    try {
      // Enforce max entries
      const trimmed = entries.slice(0, MAX_ENTRIES);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (e) {
      console.error('Storage: Failed to save history', e);
    }
  }

  /**
   * Save an analysis entry
   * @param {'single'|'versus'|'bulk'} type
   * @param {Object} data
   * @returns {Object} The saved entry
   */
  function saveAnalysis(type, data) {
    const entry = {
      id: uuid(),
      type,
      timestamp: new Date().toISOString(),
      data,
    };
    const entries = getAll();
    entries.unshift(entry); // Add to beginning
    saveAll(entries);
    return entry;
  }

  /**
   * Get filtered history
   * @param {Object} filters - { type, sentiment, search, limit }
   * @returns {Object[]}
   */
  function getHistory(filters = {}) {
    let entries = getAll();

    if (filters.type && filters.type !== 'all') {
      entries = entries.filter(e => e.type === filters.type);
    }

    if (filters.sentiment && filters.sentiment !== 'all') {
      entries = entries.filter(e => {
        if (e.type === 'single') {
          return e.data.result?.sentiment === filters.sentiment;
        }
        if (e.type === 'bulk') {
          // For bulk, check if the dominant sentiment matches
          const agg = e.data.aggregate;
          if (!agg) return false;
          const max = Math.max(agg.positive, agg.negative, agg.neutral);
          if (filters.sentiment === 'positive') return agg.positive === max;
          if (filters.sentiment === 'negative') return agg.negative === max;
          return agg.neutral === max;
        }
        return true; // versus shows all
      });
    }

    if (filters.search) {
      const q = filters.search.toLowerCase();
      entries = entries.filter(e => {
        const data = e.data;
        if (e.type === 'single') {
          return data.text?.toLowerCase().includes(q);
        }
        if (e.type === 'versus') {
          return (
            data.topicA?.name?.toLowerCase().includes(q) ||
            data.topicB?.name?.toLowerCase().includes(q)
          );
        }
        if (e.type === 'bulk') {
          return data.results?.some(r => r.text?.toLowerCase().includes(q));
        }
        return false;
      });
    }

    if (filters.limit) {
      entries = entries.slice(0, filters.limit);
    }

    return entries;
  }

  /**
   * Get a single entry by ID
   */
  function getById(id) {
    return getAll().find(e => e.id === id) || null;
  }

  /**
   * Delete a single entry
   */
  function deleteEntry(id) {
    const entries = getAll().filter(e => e.id !== id);
    saveAll(entries);
  }

  /**
   * Clear all history
   */
  function clearHistory() {
    localStorage.removeItem(STORAGE_KEY);
  }

  /**
   * Get aggregate statistics from history
   */
  function getStats() {
    const entries = getAll();
    const stats = {
      total: entries.length,
      byType: { single: 0, versus: 0, bulk: 0 },
      bySentiment: { positive: 0, negative: 0, neutral: 0 },
      recentActivity: [],
    };

    entries.forEach(e => {
      stats.byType[e.type] = (stats.byType[e.type] || 0) + 1;

      if (e.type === 'single' && e.data.result) {
        stats.bySentiment[e.data.result.sentiment]++;
      }
    });

    // Last 7 days activity
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const count = entries.filter(e =>
        e.timestamp.startsWith(dateStr)
      ).length;
      stats.recentActivity.push({
        date: dateStr,
        label: date.toLocaleDateString('en-US', { weekday: 'short' }),
        count,
      });
    }

    return stats;
  }

  // Public API
  return {
    saveAnalysis,
    getHistory,
    getById,
    deleteEntry,
    clearHistory,
    getStats,
  };
})();
