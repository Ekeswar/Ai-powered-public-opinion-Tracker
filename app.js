/* ============================================
   OPINION TRACKER — App Controller
   ============================================ */

const App = (() => {
  let activeTab = 'public';

  function init() {
    setupTabs();
    switchTab('public');
  }

  function setupTabs() {
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        if (target) switchTab(target);
      });
    });
  }

  function switchTab(tabName) {
    activeTab = tabName;

    // Update nav
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    const activeNavTab = document.querySelector(`.nav-tab[data-tab="${tabName}"]`);
    if (activeNavTab) activeNavTab.classList.add('active');

    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(c => {
      c.classList.remove('active');
      c.style.display = 'none';
    });

    // Show target tab
    const target = document.getElementById('tab-' + tabName);
    if (target) {
      target.style.display = 'block';
      target.classList.add('active');
    }

    // Initialize module
    switch (tabName) {
      case 'public':
        PublicOpinions.init(target);
        break;
      case 'analyze':
        Tracker.init(target);
        break;
      case 'versus':
        Versus.init(target);
        break;
      case 'bulk':
        Bulk.init(target);
        break;
      case 'history':
        History.init(target);
        break;
    }

    // Update hero visibility
    const hero = document.getElementById('hero-section');
    if (hero) {
      hero.style.display = tabName === 'analyze' ? 'block' : 'none';
    }
  }

  return { init, switchTab };
})();

// Boot
document.addEventListener('DOMContentLoaded', App.init);
