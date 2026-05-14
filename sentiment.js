/* ============================================
   OPINION TRACKER — Sentiment Analysis Engine
   ============================================ */

const SentimentEngine = (() => {
  // Comprehensive word lexicon with scores (-5 to +5)
  const LEXICON = {
    // Strong Positive (+4 to +5)
    'amazing': 5, 'excellent': 5, 'outstanding': 5, 'incredible': 5, 'brilliant': 5,
    'phenomenal': 5, 'exceptional': 5, 'superb': 5, 'magnificent': 5, 'perfect': 5,
    'wonderful': 4, 'fantastic': 4, 'awesome': 4, 'marvelous': 4, 'spectacular': 4,
    'terrific': 4, 'fabulous': 4, 'splendid': 4, 'glorious': 4, 'remarkable': 4,

    // Moderate Positive (+2 to +3)
    'great': 3, 'love': 3, 'best': 3, 'beautiful': 3, 'delightful': 3,
    'impressive': 3, 'lovely': 3, 'superior': 3, 'thrilling': 3, 'exciting': 3,
    'good': 2, 'nice': 2, 'like': 2, 'happy': 2, 'glad': 2,
    'pleased': 2, 'enjoy': 2, 'enjoyed': 2, 'fun': 2, 'positive': 2,
    'helpful': 2, 'useful': 2, 'effective': 2, 'efficient': 2, 'reliable': 2,
    'innovative': 3, 'revolutionary': 3, 'creative': 2, 'inspiring': 3, 'motivated': 2,
    'elegant': 3, 'charming': 2, 'graceful': 2, 'vibrant': 2, 'refreshing': 2,

    // Mild Positive (+1)
    'okay': 1, 'ok': 1, 'fine': 1, 'decent': 1, 'fair': 1,
    'acceptable': 1, 'adequate': 1, 'reasonable': 1, 'satisfactory': 1, 'suitable': 1,
    'interesting': 1, 'cool': 1, 'neat': 1, 'solid': 1, 'stable': 1,
    'smooth': 1, 'clean': 1, 'clear': 1, 'bright': 1, 'warm': 1,
    'comfortable': 1, 'convenient': 1, 'easy': 1, 'simple': 1, 'quick': 1,
    'agree': 1, 'support': 1, 'recommend': 2, 'appreciate': 2, 'thankful': 2,
    'grateful': 2, 'blessed': 2, 'hopeful': 1, 'optimistic': 2, 'confident': 1,
    'progress': 1, 'improvement': 1, 'benefit': 1, 'advantage': 1, 'opportunity': 1,
    'succeed': 2, 'success': 2, 'win': 2, 'victory': 2, 'triumph': 3,
    'growth': 1, 'prosper': 2, 'thrive': 2, 'flourish': 2, 'bloom': 1,

    // Mild Negative (-1)
    'boring': -1, 'dull': -1, 'mediocre': -1, 'average': -1, 'meh': -1,
    'bland': -1, 'ordinary': -1, 'plain': -1, 'slow': -1, 'old': -1,
    'concern': -1, 'concerned': -1, 'worry': -1, 'worried': -1, 'doubt': -1,
    'uncertain': -1, 'confused': -1, 'confusing': -1, 'complicated': -1, 'difficult': -1,
    'hard': -1, 'tough': -1, 'challenging': -1, 'struggle': -1, 'issue': -1,
    'problem': -1, 'trouble': -1, 'annoying': -2, 'frustrating': -2, 'disappointing': -2,

    // Moderate Negative (-2 to -3)
    'bad': -2, 'poor': -2, 'weak': -2, 'wrong': -2, 'fail': -2,
    'failure': -2, 'mistake': -2, 'error': -2, 'broken': -2, 'flawed': -2,
    'ugly': -2, 'messy': -2, 'clumsy': -2, 'sloppy': -2, 'careless': -2,
    'hate': -3, 'dislike': -3, 'worst': -3, 'awful': -3, 'terrible': -3,
    'horrible': -3, 'dreadful': -3, 'pathetic': -3, 'miserable': -3, 'lousy': -3,
    'angry': -3, 'furious': -3, 'outraged': -3, 'disgusted': -3, 'upset': -2,
    'sad': -2, 'unhappy': -2, 'depressed': -3, 'anxious': -2, 'stressed': -2,
    'painful': -2, 'harmful': -3, 'dangerous': -3, 'risky': -2, 'toxic': -3,
    'corrupt': -3, 'dishonest': -3, 'unfair': -3, 'unjust': -3, 'biased': -2,
    'waste': -2, 'useless': -3, 'pointless': -3, 'meaningless': -2, 'worthless': -3,

    // Strong Negative (-4 to -5)
    'atrocious': -5, 'abysmal': -5, 'catastrophic': -5, 'disastrous': -5, 'horrendous': -5,
    'appalling': -5, 'despicable': -5, 'repulsive': -5, 'revolting': -5, 'vile': -5,
    'devastating': -4, 'ruinous': -4, 'abhorrent': -4, 'detestable': -4, 'nightmarish': -4,
    'unbearable': -4, 'intolerable': -4, 'unacceptable': -4, 'deplorable': -4, 'heinous': -5,
    'scam': -4, 'fraud': -4, 'lie': -3, 'liar': -4, 'cheat': -4,
    'steal': -4, 'destroy': -4, 'ruin': -4, 'crash': -3, 'collapse': -3,
  };

  // Negation words that flip sentiment
  const NEGATORS = new Set([
    'not', "n't", 'no', 'never', 'neither', 'nor', 'none', 'nobody',
    'nothing', 'nowhere', 'hardly', 'barely', 'scarcely', 'rarely',
    'seldom', 'without', 'dont', "don't", "doesn't", "didn't",
    "won't", "wouldn't", "couldn't", "shouldn't", "isn't", "aren't",
    "wasn't", "weren't", "hasn't", "haven't", "hadn't", "cannot", "can't"
  ]);

  // Intensifiers that amplify sentiment
  const INTENSIFIERS = {
    'very': 1.5, 'really': 1.5, 'extremely': 2.0, 'incredibly': 2.0,
    'absolutely': 2.0, 'completely': 1.8, 'totally': 1.8, 'utterly': 2.0,
    'highly': 1.5, 'deeply': 1.5, 'so': 1.3, 'super': 1.5,
    'quite': 1.2, 'rather': 1.1, 'fairly': 1.1, 'pretty': 1.2,
    'most': 1.5, 'especially': 1.5, 'particularly': 1.3, 'remarkably': 1.5,
  };

  // Diminishers that reduce sentiment
  const DIMINISHERS = {
    'slightly': 0.5, 'somewhat': 0.6, 'a bit': 0.5, 'a little': 0.5,
    'marginally': 0.4, 'mildly': 0.5, 'partly': 0.6, 'sort of': 0.5,
    'kind of': 0.5, 'kinda': 0.5, 'sorta': 0.5,
  };

  // Emoji sentiment map
  const EMOJIS = {
    '😀': 3, '😃': 3, '😄': 3, '😁': 3, '😆': 3, '😂': 3, '🤣': 3,
    '😊': 2, '😇': 2, '🥰': 3, '😍': 3, '🤩': 4, '😘': 2, '😗': 1,
    '😋': 2, '😎': 2, '🤗': 2, '🥳': 3, '👍': 2, '👏': 2, '🎉': 3,
    '❤️': 3, '💕': 3, '💖': 3, '💯': 4, '🔥': 2, '⭐': 3, '🌟': 3,
    '✅': 2, '✨': 2, '🙌': 3, '💪': 2, '🏆': 3,
    '😐': 0, '😑': 0, '🤔': 0, '😶': 0,
    '😕': -1, '😟': -1, '🙁': -2, '☹️': -2, '😢': -2, '😭': -3,
    '😤': -2, '😡': -3, '🤬': -4, '😠': -3, '💔': -3, '👎': -2,
    '😱': -2, '😰': -2, '😨': -2, '🤮': -4, '🤢': -3, '💩': -3,
    '😈': -2, '👿': -3, '🚫': -2, '❌': -2, '⚠️': -1,
  };

  /**
   * Analyze a single text for sentiment
   * @param {string} text - The opinion text to analyze
   * @returns {Object} Analysis result
   */
  function analyze(text) {
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return {
        score: 0,
        normalizedScore: 0,
        sentiment: 'neutral',
        confidence: 0,
        keywords: [],
        breakdown: { positive: 0, negative: 0, neutral: 0 },
        wordCount: 0,
      };
    }

    const cleanText = text.toLowerCase().trim();
    const words = cleanText.match(/[\w']+|[^\s\w]/g) || [];
    const positiveKeywords = [];
    const negativeKeywords = [];

    let totalScore = 0;
    let scoredWords = 0;
    let positiveCount = 0;
    let negativeCount = 0;

    // Check emojis
    for (const [emoji, score] of Object.entries(EMOJIS)) {
      if (text.includes(emoji)) {
        totalScore += score;
        scoredWords++;
        if (score > 0) {
          positiveKeywords.push({ word: emoji, score });
          positiveCount++;
        } else if (score < 0) {
          negativeKeywords.push({ word: emoji, score });
          negativeCount++;
        }
      }
    }

    // Process words
    for (let i = 0; i < words.length; i++) {
      const word = words[i].replace(/[^a-z']/g, '');
      if (!word) continue;

      let wordScore = LEXICON[word] || 0;

      if (wordScore === 0) continue;

      // Check for negation in previous 3 words
      let negated = false;
      for (let j = Math.max(0, i - 3); j < i; j++) {
        const prevWord = words[j].replace(/[^a-z']/g, '');
        if (NEGATORS.has(prevWord)) {
          negated = true;
          break;
        }
      }

      if (negated) {
        wordScore *= -0.75; // Negate with slight reduction
      }

      // Check for intensifiers in previous 2 words
      for (let j = Math.max(0, i - 2); j < i; j++) {
        const prevWord = words[j].replace(/[^a-z']/g, '');
        if (INTENSIFIERS[prevWord]) {
          wordScore *= INTENSIFIERS[prevWord];
          break;
        }
        if (DIMINISHERS[prevWord]) {
          wordScore *= DIMINISHERS[prevWord];
          break;
        }
      }

      totalScore += wordScore;
      scoredWords++;

      const originalWord = words[i];
      if (wordScore > 0) {
        positiveKeywords.push({ word: originalWord, score: wordScore });
        positiveCount++;
      } else if (wordScore < 0) {
        negativeKeywords.push({ word: originalWord, score: wordScore });
        negativeCount++;
      }
    }

    // Check for exclamation marks (amplify)
    const exclamations = (text.match(/!/g) || []).length;
    if (exclamations > 0 && totalScore !== 0) {
      totalScore *= (1 + exclamations * 0.1);
    }

    // Check for ALL CAPS words (amplify)
    const capsWords = text.match(/\b[A-Z]{2,}\b/g) || [];
    if (capsWords.length > 0 && totalScore !== 0) {
      totalScore *= (1 + capsWords.length * 0.15);
    }

    // Normalize score to -1 to 1 range
    const maxPossibleScore = Math.max(scoredWords * 3, 1);
    const normalizedScore = Math.max(-1, Math.min(1, totalScore / maxPossibleScore));

    // Determine sentiment
    let sentiment;
    if (normalizedScore >= 0.1) sentiment = 'positive';
    else if (normalizedScore <= -0.1) sentiment = 'negative';
    else sentiment = 'neutral';

    // Calculate confidence (0-100)
    const confidence = Math.min(100, Math.round(
      (Math.abs(normalizedScore) * 60) +
      (Math.min(scoredWords, 10) / 10 * 30) +
      (words.length > 5 ? 10 : words.length * 2)
    ));

    // Sort keywords by absolute score
    positiveKeywords.sort((a, b) => b.score - a.score);
    negativeKeywords.sort((a, b) => a.score - b.score);

    return {
      score: Math.round(totalScore * 100) / 100,
      normalizedScore: Math.round(normalizedScore * 1000) / 1000,
      sentiment,
      confidence,
      keywords: [
        ...positiveKeywords.slice(0, 5).map(k => ({ ...k, type: 'positive' })),
        ...negativeKeywords.slice(0, 5).map(k => ({ ...k, type: 'negative' })),
      ],
      breakdown: {
        positive: positiveCount,
        negative: negativeCount,
        neutral: Math.max(0, words.filter(w => w.match(/[a-z]/i)).length - positiveCount - negativeCount),
      },
      wordCount: words.filter(w => w.match(/[a-z]/i)).length,
    };
  }

  /**
   * Analyze multiple texts and return aggregate results
   * @param {string[]} texts - Array of opinion texts
   * @returns {Object} Aggregate analysis
   */
  function analyzeBulk(texts) {
    const results = texts
      .filter(t => t && t.trim().length > 0)
      .map((text, index) => ({
        index,
        text: text.trim(),
        ...analyze(text),
      }));

    if (results.length === 0) {
      return {
        results: [],
        aggregate: {
          total: 0,
          positive: 0,
          negative: 0,
          neutral: 0,
          averageScore: 0,
          averageConfidence: 0,
          mostPositive: null,
          mostNegative: null,
          topPositiveKeywords: [],
          topNegativeKeywords: [],
        },
      };
    }

    const positive = results.filter(r => r.sentiment === 'positive').length;
    const negative = results.filter(r => r.sentiment === 'negative').length;
    const neutral = results.filter(r => r.sentiment === 'neutral').length;

    // Find most positive and negative
    const sorted = [...results].sort((a, b) => b.normalizedScore - a.normalizedScore);
    const mostPositive = sorted[0];
    const mostNegative = sorted[sorted.length - 1];

    // Aggregate keywords
    const keywordMap = {};
    results.forEach(r => {
      r.keywords.forEach(k => {
        const key = k.word.toLowerCase();
        if (!keywordMap[key]) {
          keywordMap[key] = { word: k.word, count: 0, type: k.type, totalScore: 0 };
        }
        keywordMap[key].count++;
        keywordMap[key].totalScore += k.score;
      });
    });

    const allKeywords = Object.values(keywordMap);
    const topPositiveKeywords = allKeywords
      .filter(k => k.type === 'positive')
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const topNegativeKeywords = allKeywords
      .filter(k => k.type === 'negative')
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return {
      results,
      aggregate: {
        total: results.length,
        positive,
        negative,
        neutral,
        averageScore: Math.round(
          (results.reduce((sum, r) => sum + r.normalizedScore, 0) / results.length) * 1000
        ) / 1000,
        averageConfidence: Math.round(
          results.reduce((sum, r) => sum + r.confidence, 0) / results.length
        ),
        mostPositive,
        mostNegative,
        topPositiveKeywords,
        topNegativeKeywords,
      },
    };
  }

  // Public API
  return { analyze, analyzeBulk };
})();
