import {
  COMPULSORY_CATEGORIES,
  ADDITIONAL_CATEGORIES,
  ALL_CATEGORIES,
} from './config.js';
import { state } from './state.js';

// ─────────────────────────────────────────────────────────────────────────
// Render the category list
// ─────────────────────────────────────────────────────────────────────────

function createCatItem(cat) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'cat-item';
  el.dataset.categoryId = cat.id;
  el.innerHTML =
    `<i data-lucide="${cat.icon}" class="cat-icon" aria-hidden="true"></i>` +
    `<span class="cat-label"></span>`;
  el.querySelector('.cat-label').textContent = cat.label;

  el.addEventListener('click', () => {
    // Phase B will wire up playlist loading here.
    console.log('Category clicked:', cat.id);
  });

  return el;
}

function renderCategoryList() {
  const container = document.getElementById('categoryList');
  if (!container) return;
  container.innerHTML = '';

  // Compulsory first
  for (const cat of COMPULSORY_CATEGORIES) {
    container.appendChild(createCatItem(cat));
  }

  // Divider + section label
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

  // Badge count
  const badge = document.getElementById('categoryCount');
  if (badge) badge.textContent = String(ALL_CATEGORIES.length);
}

// ─────────────────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  renderCategoryList();

  // Render Lucide icons (must run after any dynamic render)
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }

  console.log('[Phase A] Shell loaded. Categories rendered:', ALL_CATEGORIES.length);
});
