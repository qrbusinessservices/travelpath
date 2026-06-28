/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * This file owns visible page changes. Business rules stay in other modules,
 * while this layer handles steps, progress, messages, buttons, and accessible
 * live-region announcements.
 */

import { escapeHtml } from './utils.js';

const STEP_ORDER = ['welcome', 'location', 'starting-point', 'unit', 'route'];

export class NavigatorUI {
  constructor() {
    this.steps = [...document.querySelectorAll('.step')];
    this.progressItems = [...document.querySelectorAll('[data-progress]')];
    this.toastRegion = document.getElementById('toastRegion');
    this.screenReaderStatus = document.getElementById('screenReaderStatus');
  }

  showStep(stepId, progressKey = null) {
    for (const step of this.steps) {
      const isTarget = step.id === stepId;
      step.hidden = !isTarget;
      step.classList.toggle('active', isTarget);
    }

    if (progressKey) this.setProgress(progressKey);

    const target = document.getElementById(stepId);
    const heading = target?.querySelector('h2');
    requestAnimationFrame(() => {
      (heading || target)?.focus?.({ preventScroll: true });
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  setProgress(currentKey) {
    const currentIndex = STEP_ORDER.indexOf(currentKey);
    for (const item of this.progressItems) {
      const index = STEP_ORDER.indexOf(item.dataset.progress);
      item.classList.toggle('current', index === currentIndex);
      item.classList.toggle('complete', index < currentIndex);
    }
  }

  announce(message) {
    this.screenReaderStatus.textContent = '';
    window.setTimeout(() => {
      this.screenReaderStatus.textContent = message;
    }, 20);
  }

  toast(message, type = 'information', duration = 4200) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    this.toastRegion.append(toast);
    window.setTimeout(() => toast.remove(), duration);
  }

  setOfficeStatus(status) {
    const dot = document.getElementById('openStatusDot');
    const text = document.getElementById('openStatusText');
    const clock = document.getElementById('facilityClock');
    dot.classList.toggle('open', status.isOpen);
    dot.classList.toggle('closed', !status.isOpen);
    text.textContent = status.isOpen
      ? `Office open until ${status.formattedClosingTime}`
      : 'Office currently closed';
    clock.textContent = status.formattedTime;
  }

  renderStartingPoints(points, onSelect) {
    const container = document.getElementById('startingPointOptions');
    container.replaceChildren();

    for (const point of points) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice-card';
      button.setAttribute('role', 'listitem');
      button.innerHTML = `
        <span class="choice-number">${point.number}</span>
        <strong>${escapeHtml(point.title)}</strong>
        <small>Select this location</small>
      `;
      button.addEventListener('click', () => onSelect(point));
      container.append(button);
    }
  }

  renderList(elementId, items) {
    const list = document.getElementById(elementId);
    list.replaceChildren();
    for (const item of items) {
      const li = document.createElement('li');
      li.textContent = item;
      list.append(li);
    }
  }

  renderDirections(directions) {
    const list = document.getElementById('directionsList');
    list.replaceChildren();
    directions.forEach((direction, index) => {
      const li = document.createElement('li');
      li.dataset.stepNumber = String(index + 1);
      const title = document.createElement('strong');
      title.textContent = direction.action;
      const detail = document.createElement('span');
      detail.textContent = direction.detail;
      li.append(title, detail);
      list.append(li);
    });
  }

  renderRecentSearches(units, onSelect) {
    const section = document.getElementById('recentSearchesSection');
    const container = document.getElementById('recentSearches');
    container.replaceChildren();
    section.hidden = units.length === 0;

    for (const unit of units) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'search-chip';
      button.textContent = unit;
      button.addEventListener('click', () => onSelect(unit));
      container.append(button);
    }
  }

  showFatalError(message) {
    document.getElementById('fatalErrorMessage').textContent = message;
    this.showStep('step-fatal-error');
  }
}
