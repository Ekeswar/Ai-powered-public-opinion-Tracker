/* ============================================
   OPINION TRACKER — Topic vs Topic Module
   ============================================ */

const Versus = (() => {
  let container;

  function init(el) {
    container = el;
    render();
  }

  function render() {
    container.innerHTML = `
      <div class="container">
        <div class="section">
          <div style="text-align: center; margin-bottom: var(--space-xl);">
            <h3 class="section-title animate-fade-in-up">⚔️ Topic vs Topic</h3>
            <p class="section-subtitle animate-fade-in-up delay-1">Compare two topics head-to-head by entering opinions for each side</p>
          </div>

          <div class="vs-container animate-fade-in-up delay-2">
            <!-- Topic A -->
            <div class="vs-panel" id="vs-panel-a">
              <div class="input-group">
                <label class="input-label" for="vs-topic-a-name">Topic A Name</label>
                <input type="text" id="vs-topic-a-name" class="text-input" placeholder="e.g. iPhone" />
              </div>
              <div class="input-group">
                <label class="input-label" for="vs-topic-a-opinions">Opinions (one per line)</label>
                <textarea id="vs-topic-a-opinions" class="text-input" rows="6"
                  placeholder="Enter opinions about Topic A...\nOne opinion per line"></textarea>
              </div>
            </div>

            <!-- VS Badge -->
            <div class="vs-divider">
              <div class="vs-badge animate-pulse-glow">VS</div>
            </div>

            <!-- Topic B -->
            <div class="vs-panel" id="vs-panel-b">
              <div class="input-group">
                <label class="input-label" for="vs-topic-b-name">Topic B Name</label>
                <input type="text" id="vs-topic-b-name" class="text-input" placeholder="e.g. Android" />
              </div>
              <div class="input-group">
                <label class="input-label" for="vs-topic-b-opinions">Opinions (one per line)</label>
                <textarea id="vs-topic-b-opinions" class="text-input" rows="6"
                  placeholder="Enter opinions about Topic B...\nOne opinion per line"></textarea>
              </div>
            </div>
          </div>

          <div style="text-align: center; margin-top: var(--space-xl);" class="animate-fade-in-up delay-3">
            <button class="btn btn-primary" onclick="Versus.compare()" style="padding: var(--space-md) var(--space-2xl);">
              <span>⚡</span> Compare Topics
            </button>
          </div>

          <!-- Sample data -->
          <div style="text-align: center; margin-top: var(--space-md);" class="animate-fade-in-up delay-4">
            <button class="btn btn-secondary btn-sm" onclick="Versus.loadSample()">Load Sample Data</button>
          </div>

          <div id="vs-result"></div>
        </div>
      </div>
    `;
  }

  function loadSample() {
    document.getElementById('vs-topic-a-name').value = 'Remote Work';
    document.getElementById('vs-topic-b-name').value = 'Office Work';
    document.getElementById('vs-topic-a-opinions').value =
      `I love working from home, it's so convenient and flexible
Great for productivity, no commute saves me hours every day
Remote work gives me the freedom to manage my schedule perfectly
Sometimes I feel isolated and miss the social interactions
The work-life balance is amazing when working remotely
Technology makes collaboration easy even from different locations`;

    document.getElementById('vs-topic-b-opinions').value =
      `Office environment helps me stay focused and motivated
I hate the long commute, it's exhausting and wasteful
Collaborating in person is so much better and more creative
The office politics are terrible and stressful
Great for networking and building professional relationships
The rigid schedule is frustrating and outdated`;
  }

  function compare() {
    const nameA = document.getElementById('vs-topic-a-name').value.trim() || 'Topic A';
    const nameB = document.getElementById('vs-topic-b-name').value.trim() || 'Topic B';
    const opinionsA = document.getElementById('vs-topic-a-opinions').value
      .split('\n').filter(l => l.trim());
    const opinionsB = document.getElementById('vs-topic-b-opinions').value
      .split('\n').filter(l => l.trim());

    if (opinionsA.length === 0 && opinionsB.length === 0) {
      alert('Please enter opinions for at least one topic.');
      return;
    }

    const analysisA = SentimentEngine.analyzeBulk(opinionsA);
    const analysisB = SentimentEngine.analyzeBulk(opinionsB);

    // Save to history
    Storage.saveAnalysis('versus', {
      topicA: { name: nameA, opinions: opinionsA, analysis: analysisA },
      topicB: { name: nameB, opinions: opinionsB, analysis: analysisB },
    });

    showResults(nameA, nameB, analysisA, analysisB);
  }

  function showResults(nameA, nameB, analysisA, analysisB) {
    const resultEl = document.getElementById('vs-result');
    const aggA = analysisA.aggregate;
    const aggB = analysisB.aggregate;

    // Determine winner
    const scoreA = aggA.averageScore;
    const scoreB = aggB.averageScore;
    let winner, winnerName;
    if (scoreA > scoreB + 0.05) { winner = 'A'; winnerName = nameA; }
    else if (scoreB > scoreA + 0.05) { winner = 'B'; winnerName = nameB; }
    else { winner = 'tie'; winnerName = 'Tie'; }

    // Bar widths
    const totalPos = aggA.positive + aggB.positive || 1;
    const totalNeg = aggA.negative + aggB.negative || 1;
    const posWidthA = Math.round((aggA.positive / totalPos) * 100);
    const posWidthB = 100 - posWidthA;
    const negWidthA = Math.round((aggA.negative / totalNeg) * 100);
    const negWidthB = 100 - negWidthA;

    // Overall bar
    const scoreRange = Math.abs(scoreA) + Math.abs(scoreB) || 1;
    const overallA = Math.round(((scoreA + 1) / ((scoreA + 1) + (scoreB + 1))) * 100) || 50;
    const overallB = 100 - overallA;

    resultEl.innerHTML = `
      <div class="vs-results animate-fade-in-up" style="margin-top: var(--space-2xl);">
        <!-- Winner Announcement -->
        <div class="glass-card-static" style="text-align: center; margin-bottom: var(--space-xl);">
          ${winner !== 'tie' ? `
            <span class="winner-trophy animate-trophy">🏆</span>
            <h3 style="margin-bottom: var(--space-sm);">${winnerName} Wins!</h3>
            <p style="color: var(--text-secondary);">With a more positive overall sentiment</p>
          ` : `
            <span class="winner-trophy" style="font-size: 48px;">🤝</span>
            <h3 style="margin-bottom: var(--space-sm);">It's a Tie!</h3>
            <p style="color: var(--text-secondary);">Both topics have similar sentiment scores</p>
          `}
        </div>

        <!-- Comparison Stats -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-lg); margin-bottom: var(--space-xl);">
          <div class="glass-card-static ${winner === 'A' ? 'winner' : ''}" style="${winner === 'A' ? 'border-color: var(--positive); box-shadow: 0 0 30px var(--positive-glow);' : ''}">
            <h4 style="margin-bottom: var(--space-md); display: flex; align-items: center; gap: var(--space-sm);">
              ${winner === 'A' ? '🏆' : ''} ${nameA}
            </h4>
            <div class="stats-grid" style="grid-template-columns: 1fr 1fr;">
              <div class="stat-card" style="padding: var(--space-md);">
                <div class="stat-value" style="font-size: var(--text-xl); color: var(--positive);">${aggA.positive}</div>
                <div class="stat-label">Positive</div>
              </div>
              <div class="stat-card" style="padding: var(--space-md);">
                <div class="stat-value" style="font-size: var(--text-xl); color: var(--negative);">${aggA.negative}</div>
                <div class="stat-label">Negative</div>
              </div>
            </div>
            <div style="margin-top: var(--space-md); text-align: center;">
              <span style="font-size: var(--text-sm); color: var(--text-muted);">Average Score</span>
              <div style="font-family: var(--font-heading); font-size: var(--text-2xl); font-weight: 800; color: ${scoreA >= 0 ? 'var(--positive)' : 'var(--negative)'};">
                ${scoreA >= 0 ? '+' : ''}${(scoreA * 100).toFixed(0)}
              </div>
            </div>
          </div>

          <div class="glass-card-static ${winner === 'B' ? 'winner' : ''}" style="${winner === 'B' ? 'border-color: var(--positive); box-shadow: 0 0 30px var(--positive-glow);' : ''}">
            <h4 style="margin-bottom: var(--space-md); display: flex; align-items: center; gap: var(--space-sm);">
              ${winner === 'B' ? '🏆' : ''} ${nameB}
            </h4>
            <div class="stats-grid" style="grid-template-columns: 1fr 1fr;">
              <div class="stat-card" style="padding: var(--space-md);">
                <div class="stat-value" style="font-size: var(--text-xl); color: var(--positive);">${aggB.positive}</div>
                <div class="stat-label">Positive</div>
              </div>
              <div class="stat-card" style="padding: var(--space-md);">
                <div class="stat-value" style="font-size: var(--text-xl); color: var(--negative);">${aggB.negative}</div>
                <div class="stat-label">Negative</div>
              </div>
            </div>
            <div style="margin-top: var(--space-md); text-align: center;">
              <span style="font-size: var(--text-sm); color: var(--text-muted);">Average Score</span>
              <div style="font-family: var(--font-heading); font-size: var(--text-2xl); font-weight: 800; color: ${scoreB >= 0 ? 'var(--positive)' : 'var(--negative)'};">
                ${scoreB >= 0 ? '+' : ''}${(scoreB * 100).toFixed(0)}
              </div>
            </div>
          </div>
        </div>

        <!-- Comparison Bars -->
        <div class="glass-card-static" style="margin-bottom: var(--space-xl);">
          <h4 style="margin-bottom: var(--space-lg);">Head-to-Head Comparison</h4>

          <div style="margin-bottom: var(--space-lg);">
            <div style="display: flex; justify-content: space-between; margin-bottom: var(--space-sm);">
              <span style="font-size: var(--text-sm); color: var(--text-secondary);">${nameA}</span>
              <span style="font-size: var(--text-sm); font-weight: 600;">Overall Sentiment</span>
              <span style="font-size: var(--text-sm); color: var(--text-secondary);">${nameB}</span>
            </div>
            <div class="vs-comparison-bar">
              <div class="vs-bar-segment vs-bar-a" style="width: ${overallA}%;">${overallA}%</div>
              <div class="vs-bar-segment vs-bar-b" style="width: ${overallB}%;">${overallB}%</div>
            </div>
          </div>

          <div style="margin-bottom: var(--space-lg);">
            <div style="display: flex; justify-content: space-between; margin-bottom: var(--space-sm);">
              <span style="font-size: var(--text-sm); color: var(--positive);">${aggA.positive}</span>
              <span style="font-size: var(--text-sm); font-weight: 600; color: var(--positive);">Positive Opinions</span>
              <span style="font-size: var(--text-sm); color: var(--positive);">${aggB.positive}</span>
            </div>
            <div class="vs-comparison-bar">
              <div class="vs-bar-segment" style="width: ${posWidthA}%; background: var(--positive);">${posWidthA}%</div>
              <div class="vs-bar-segment" style="width: ${posWidthB}%; background: var(--positive-light); opacity: 0.6;">${posWidthB}%</div>
            </div>
          </div>

          <div>
            <div style="display: flex; justify-content: space-between; margin-bottom: var(--space-sm);">
              <span style="font-size: var(--text-sm); color: var(--negative);">${aggA.negative}</span>
              <span style="font-size: var(--text-sm); font-weight: 600; color: var(--negative);">Negative Opinions</span>
              <span style="font-size: var(--text-sm); color: var(--negative);">${aggB.negative}</span>
            </div>
            <div class="vs-comparison-bar">
              <div class="vs-bar-segment" style="width: ${negWidthA}%; background: var(--negative);">${negWidthA}%</div>
              <div class="vs-bar-segment" style="width: ${negWidthB}%; background: var(--negative-light); opacity: 0.6;">${negWidthB}%</div>
            </div>
          </div>
        </div>

        <!-- Individual Opinions Breakdown -->
        <div class="glass-card-static">
          <h4 style="margin-bottom: var(--space-lg);">Opinion Breakdown</h4>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-lg);">
            <div>
              <h5 style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: var(--space-md);">${nameA} Opinions</h5>
              ${analysisA.results.map(r => `
                <div style="display: flex; align-items: flex-start; gap: var(--space-sm); margin-bottom: var(--space-sm); padding: var(--space-sm); border-radius: var(--radius-sm); background: var(--bg-card);">
                  <span class="sentiment-badge ${r.sentiment}" style="font-size: var(--text-xs); padding: 2px 8px; flex-shrink: 0;">
                    ${r.sentiment === 'positive' ? '👍' : r.sentiment === 'negative' ? '👎' : '😐'}
                  </span>
                  <span style="font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.4;">${r.text}</span>
                </div>
              `).join('')}
            </div>
            <div>
              <h5 style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: var(--space-md);">${nameB} Opinions</h5>
              ${analysisB.results.map(r => `
                <div style="display: flex; align-items: flex-start; gap: var(--space-sm); margin-bottom: var(--space-sm); padding: var(--space-sm); border-radius: var(--radius-sm); background: var(--bg-card);">
                  <span class="sentiment-badge ${r.sentiment}" style="font-size: var(--text-xs); padding: 2px 8px; flex-shrink: 0;">
                    ${r.sentiment === 'positive' ? '👍' : r.sentiment === 'negative' ? '👎' : '😐'}
                  </span>
                  <span style="font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.4;">${r.text}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return { init, compare, loadSample };
})();
