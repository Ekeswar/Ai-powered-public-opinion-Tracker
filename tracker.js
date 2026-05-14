/* ============================================
   OPINION TRACKER — Single Opinion Tracker
   ============================================ */

const Tracker = (() => {
  let container;

  function init(el) {
    container = el;
    render();
  }

  function render() {
    container.innerHTML = `
      <div class="container">
        <div class="section">
          <div class="glass-card animate-fade-in-up" style="max-width: 800px; margin: 0 auto;">
            <h3 class="section-title">🔍 Analyze Opinion</h3>
            <p class="section-subtitle">Enter any opinion or text to instantly analyze its sentiment</p>

            <div class="input-group">
              <label class="input-label" for="tracker-input">Your Opinion</label>
              <textarea
                id="tracker-input"
                class="text-input"
                placeholder="Type or paste your opinion here... e.g. 'I absolutely love this new product, it's incredibly useful!'"
                rows="4"
              ></textarea>
            </div>

            <div style="display: flex; gap: var(--space-md); align-items: center;">
              <button id="tracker-analyze-btn" class="btn btn-primary" onclick="Tracker.analyzeOpinion()">
                <span>⚡</span> Analyze Sentiment
              </button>
              <button id="tracker-clear-btn" class="btn btn-secondary btn-sm" onclick="Tracker.clearResult()" style="display: none;">
                Clear
              </button>
            </div>

            <div id="tracker-result" style="display: none;"></div>
          </div>

          <!-- Sample opinions -->
          <div class="glass-card animate-fade-in-up delay-2" style="max-width: 800px; margin: var(--space-xl) auto 0;">
            <h4 style="font-size: var(--text-base); margin-bottom: var(--space-md); color: var(--text-secondary);">
              💡 Try these examples
            </h4>
            <div style="display: flex; flex-wrap: wrap; gap: var(--space-sm);">
              <button class="btn btn-secondary btn-sm" onclick="Tracker.loadSample(0)">Positive Example</button>
              <button class="btn btn-secondary btn-sm" onclick="Tracker.loadSample(1)">Negative Example</button>
              <button class="btn btn-secondary btn-sm" onclick="Tracker.loadSample(2)">Mixed Example</button>
              <button class="btn btn-secondary btn-sm" onclick="Tracker.loadSample(3)">Neutral Example</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  const samples = [
    "This is absolutely amazing! I love how innovative and creative the team has been. The product quality is outstanding and I'm extremely impressed with the results. Highly recommend! 🔥",
    "Terrible experience. The service was horrible, nothing worked as expected. I'm very disappointed and frustrated with the poor quality. This is the worst product I've ever used. 😡",
    "The product has some great features and the design is beautiful, but the customer support is terrible and the price is too high. I have mixed feelings about it overall.",
    "The meeting is scheduled for Tuesday. We will discuss the quarterly results and the upcoming project timeline. Please bring your reports.",
  ];

  function loadSample(index) {
    const input = document.getElementById('tracker-input');
    input.value = samples[index];
    input.focus();
  }

  function analyzeOpinion() {
    const input = document.getElementById('tracker-input');
    const text = input.value.trim();

    if (!text) {
      input.style.borderColor = 'var(--negative)';
      setTimeout(() => input.style.borderColor = '', 1500);
      return;
    }

    const result = SentimentEngine.analyze(text);

    // Save to history
    Storage.saveAnalysis('single', { text, result });

    // Show result
    showResult(result, text);

    // Show clear button
    document.getElementById('tracker-clear-btn').style.display = 'inline-flex';
  }

  function showResult(result, text) {
    const resultEl = document.getElementById('tracker-result');
    const circumference = 2 * Math.PI * 65;
    const scorePercent = (result.normalizedScore + 1) / 2; // Convert -1..1 to 0..1
    const dashOffset = circumference * (1 - scorePercent);
    const displayScore = Math.round(scorePercent * 100);

    const sentimentEmoji = result.sentiment === 'positive' ? '😊' :
                          result.sentiment === 'negative' ? '😞' : '😐';
    const sentimentColor = result.sentiment === 'positive' ? 'var(--positive)' :
                          result.sentiment === 'negative' ? 'var(--negative)' : 'var(--neutral)';

    resultEl.innerHTML = `
      <div class="result-card animate-fade-in-up" style="margin-top: var(--space-xl);">
        <div class="result-header">
          <div style="display: flex; align-items: center; gap: var(--space-md);">
            <span style="font-size: 28px;">${sentimentEmoji}</span>
            <div>
              <h4 style="margin-bottom: 2px;">Sentiment Analysis Result</h4>
              <span class="sentiment-badge ${result.sentiment}">${result.sentiment.charAt(0).toUpperCase() + result.sentiment.slice(1)}</span>
            </div>
          </div>
          <span style="font-size: var(--text-sm); color: var(--text-muted);">Score: ${result.score}</span>
        </div>

        <div class="result-grid">
          <!-- Gauge -->
          <div class="gauge-container">
            <div class="gauge">
              <svg viewBox="0 0 140 140">
                <circle class="gauge-bg" cx="70" cy="70" r="65"></circle>
                <circle class="gauge-fill ${result.sentiment}" cx="70" cy="70" r="65"
                  stroke-dasharray="${circumference}"
                  stroke-dashoffset="${circumference}"
                  data-target="${dashOffset}">
                </circle>
              </svg>
              <div class="gauge-text">
                <div class="gauge-score" style="color: ${sentimentColor};">${displayScore}</div>
                <div class="gauge-label">out of 100</div>
              </div>
            </div>
          </div>

          <!-- Details -->
          <div>
            <!-- Confidence -->
            <div class="confidence-bar-container" style="margin-bottom: var(--space-lg);">
              <div class="confidence-label">
                <span style="color: var(--text-secondary);">Confidence</span>
                <span style="font-weight: 600;">${result.confidence}%</span>
              </div>
              <div class="confidence-bar">
                <div class="confidence-fill" style="width: 0%;" data-target="${result.confidence}"></div>
              </div>
            </div>

            <!-- Word breakdown -->
            <div style="margin-bottom: var(--space-lg);">
              <p style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: var(--space-sm);">Word Breakdown</p>
              <div style="display: flex; gap: var(--space-md);">
                <div class="stat-card" style="flex: 1; padding: var(--space-md);">
                  <div class="stat-value" style="color: var(--positive); font-size: var(--text-xl);">${result.breakdown.positive}</div>
                  <div class="stat-label">Positive</div>
                </div>
                <div class="stat-card" style="flex: 1; padding: var(--space-md);">
                  <div class="stat-value" style="color: var(--negative); font-size: var(--text-xl);">${result.breakdown.negative}</div>
                  <div class="stat-label">Negative</div>
                </div>
                <div class="stat-card" style="flex: 1; padding: var(--space-md);">
                  <div class="stat-value" style="color: var(--text-secondary); font-size: var(--text-xl);">${result.breakdown.neutral}</div>
                  <div class="stat-label">Neutral</div>
                </div>
              </div>
            </div>

            <!-- Keywords -->
            ${result.keywords.length > 0 ? `
              <div>
                <p style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: var(--space-sm);">Key Words Detected</p>
                <div class="keywords-container">
                  ${result.keywords.map(k => `
                    <span class="keyword-chip ${k.type}">
                      ${k.type === 'positive' ? '↑' : '↓'} ${k.word}
                    </span>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    resultEl.style.display = 'block';

    // Animate gauge
    requestAnimationFrame(() => {
      setTimeout(() => {
        const gaugeFill = resultEl.querySelector('.gauge-fill');
        if (gaugeFill) {
          gaugeFill.style.strokeDashoffset = gaugeFill.dataset.target;
        }
        const confFill = resultEl.querySelector('.confidence-fill');
        if (confFill) {
          confFill.style.width = confFill.dataset.target + '%';
        }
      }, 100);
    });
  }

  function clearResult() {
    document.getElementById('tracker-result').style.display = 'none';
    document.getElementById('tracker-result').innerHTML = '';
    document.getElementById('tracker-input').value = '';
    document.getElementById('tracker-clear-btn').style.display = 'none';
  }

  return { init, analyzeOpinion, clearResult, loadSample };
})();
