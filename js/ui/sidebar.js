// ─────────────────────────────────────────────────────────────────────────
// Category sidebar — renders the list and handles click events
// ─────────────────────────────────────────────────────────────────────────

import { COMPULSORY_CATEGORIES, ADDITIONAL_CATEGORIES, ALL_CATEGORIES } from '../config.js';
import { state } from '../state.js';
import { renderIcons } from '../utils/helpers.js';

export function initSidebar() {
  renderCategoryList();

  // Keep active highlight in sync
  state.on('category:changed', (cat) => {
    document.querySelectorAll('.cat-item').forEach(el => {
      el.classList.toggle('active', el.dataset.categoryId === cat.id);
    });
  });
}

function renderCategoryList() {
  const container = document.getElementById('categoryList');
  if (!container) return;
  container.innerHTML = '';

  // Compulsory first
  for (const cat of COMPULSORY_CATEGORIES) {
    container.appendChild(createCatItem(cat));
  }

  // Divider
  const divider = document.createElement('div');
  divider.className = 'cat-divider';
  container.appendChild(divider);

  const label = document.createElement('div');
  label.className = 'cat-section-label';
  label.textContent = 'More categories';
  container.appendChild(label);

  // Additional
  for (const cat of ADDITIONAL_CATEGORIES) {
    container.appendChild(createCatItem(cat));
  }

  const badge = document.getElementById('categoryCount');
  if (badge) badge.textContent = String(ALL_CATEGORIES.length);

  renderIcons();
}

function createCatItem(cat) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'cat-item';
  el.dataset.categoryId = cat.id;

  const icon = document.createElement('i');
  icon.setAttribute('data-lucide', cat.icon);
  icon.className = 'cat-icon';
  icon.setAttribute('aria-hidden', 'true');

  const label = document.createElement('span');
  label.className = 'cat-label';
  label.textContent = cat.label;

  el.appendChild(icon);
  el.appendChild(label);

  el.addEventListener('click', () => {
    state.emit('category:clicked', cat);
  });

  return el;
}
