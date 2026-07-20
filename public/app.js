const DOMAINS = {
  'content-creation': [
    'social-post-generator', 'blog-writer', 'email-campaign-writer',
    'ad-copy-writer', 'carousel-creator', 'promotion-copywriter',
    'press-release-writer',
  ],
  'social-media-management': [
    'content-calendar-planner', 'hashtag-strategy', 'comment-reply-generator',
    'trending-topic-scanner', 'ugc-brief-writer',
  ],
  'research-intelligence': [
    'competitor-scanner', 'customer-persona-builder', 'market-trend-analyser',
    'keyword-researcher', 'review-analyser',
  ],
  'customer-outreach': [
    'whatsapp-blast-writer', 'loyalty-program-designer', 'customer-reengagement',
    'review-request-writer', 'event-invitation-writer',
  ],
  'analytics-reporting': [
    'campaign-report-generator', 'social-media-audit', 'campaign-planner',
    'marketing-insight-generator',
  ],
  'business-operations': [
    'staff-onboarding-doc', 'sop-writer', 'product-description-writer',
    'faq-generator',
  ],
};

function toLabel(skillName) {
  return skillName
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function buildSkillCard(skillName) {
  const template = document.getElementById('skill-panel-template');
  const card = template.content.cloneNode(true).querySelector('.skill-card');

  const toggle = card.querySelector('.skill-toggle');
  const panel = card.querySelector('.skill-panel');
  const briefInput = card.querySelector('.brief-input');
  const runBtn = card.querySelector('.run-btn');
  const clearBtn = card.querySelector('.clear-btn');
  const status = card.querySelector('.status');
  const outputBox = card.querySelector('.output-box');
  const outputText = card.querySelector('.output-text');

  toggle.textContent = toLabel(skillName);

  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
  });

  function resetPanel() {
    briefInput.value = '';
    status.hidden = true;
    status.textContent = '';
    status.classList.remove('error');
    outputBox.hidden = true;
    outputText.textContent = '';
    runBtn.disabled = false;
    runBtn.textContent = 'Run';
  }

  clearBtn.addEventListener('click', resetPanel);

  runBtn.addEventListener('click', async () => {
    const brief = briefInput.value.trim();
    if (!brief) {
      status.hidden = false;
      status.classList.add('error');
      status.textContent = 'Please describe what you need first.';
      return;
    }

    runBtn.disabled = true;
    runBtn.textContent = 'Running...';
    status.hidden = false;
    status.classList.remove('error');
    status.textContent = 'Running — this can take up to 30 seconds.';
    outputBox.hidden = true;

    try {
      const response = await fetch('/run-skill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillName, brief }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong.');
      }

      status.hidden = true;
      outputText.textContent = data.output;
      outputBox.hidden = false;
    } catch (err) {
      status.hidden = false;
      status.classList.add('error');
      status.textContent = err.message || 'Something went wrong. Please try again.';
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = 'Run';
    }
  });

  return card;
}

function renderDashboard() {
  for (const [domain, skills] of Object.entries(DOMAINS)) {
    const grid = document.getElementById(`grid-${domain}`);
    if (!grid) continue;
    for (const skillName of skills) {
      grid.appendChild(buildSkillCard(skillName));
    }
  }
}

document.addEventListener('DOMContentLoaded', renderDashboard);
