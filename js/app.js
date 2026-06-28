/**
 * Dymon Coventry Smart Navigator
 * Designed and developed by Premsingh Padya
 *
 * Why this module exists:
 * app.js coordinates the complete concierge flow. It does not contain the
 * shortest-path mathematics or validation rules; instead, it connects those
 * focused modules to the page so each concern can be tested independently.
 */

import { getOfficeStatus } from './office-hours.js';
import { evaluateUnitInput } from './unit-parser.js';
import { buildFloorGraph, graphWithUnitDestination } from './graph-builder.js';
import { dijkstra } from './dijkstra.js';
import { createRouteInstructions } from './instructions.js';
import { SpeechGuide } from './speech.js';
import { MapRenderer } from './map-renderer.js';
import { AccessJourneyAnimator } from './access-animator.js';
import { NavigatorUI } from './ui.js';
import {
  readPreferences,
  savePreferences,
  readRecentUnits,
  rememberUnit
} from './storage.js';
import { configureInstallPrompt, registerServiceWorker } from './pwa.js';
import { formatDistance, titleCaseWords, wait } from './utils.js';

class CoventryNavigatorApp {
  constructor() {
    this.ui = new NavigatorUI();
    this.speech = new SpeechGuide();
    this.preferences = readPreferences();
    this.mapRenderer = new MapRenderer(
      document.getElementById('floorMap'),
      document.getElementById('mapViewport')
    );
    this.accessAnimator = new AccessJourneyAnimator(
      document.getElementById('accessMotionMap'),
      document.getElementById('accessMotionCaption'),
      document.getElementById('accessMotionLegend')
    );

    this.config = {
      facility: null,
      unitRules: null,
      floors: new Map()
    };

    this.state = {
      guestName: '',
      officeStatus: null,
      startingPoint: null,
      currentUnitResult: null,
      currentRoute: null,
      speechText: ''
    };
  }

  async start() {
    try {
      await this.loadConfiguration();
      this.applyPreferences();
      this.bindEvents();
      this.updateOfficeClock();
      this.renderRecentSearches();
      this.applyQueryParameters();
      configureInstallPrompt(document.getElementById('installButton'));
      registerServiceWorker(() => {
        this.ui.toast('A newer version is available. Reload when convenient.', 'information', 7000);
      });
    } catch (error) {
      console.error(error);
      this.ui.showFatalError(
        'Please run the project through a local web server or GitHub Pages. The app could not read its JSON configuration files.'
      );
    }
  }

  async loadConfiguration() {
    const [facility, unitRules, floor1, floor2] = await Promise.all([
      this.fetchJson('./data/facility.json'),
      this.fetchJson('./data/unit-rules.json'),
      this.fetchJson('./data/floor1.json'),
      this.fetchJson('./data/floor2.json')
    ]);

    this.config.facility = facility;
    this.config.unitRules = unitRules;
    this.config.floors.set(1, floor1);
    this.config.floors.set(2, floor2);
    document.getElementById('mapsLink').href = facility.mapsUrl;
  }

  async fetchJson(url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`Could not load ${url}: ${response.status}`);
    }
    return response.json();
  }

  bindEvents() {
    document.getElementById('nameForm').addEventListener('submit', (event) => {
      event.preventDefault();
      this.processName();
    });

    document.getElementById('locationYes').addEventListener('click', () => this.confirmFacility(true));
    document.getElementById('locationNo').addEventListener('click', () => this.confirmFacility(false));
    document.getElementById('readyForUnit').addEventListener('click', () => this.openUnitSearch());

    const unitInput = document.getElementById('unitInput');
    unitInput.addEventListener('input', () => this.validateUnitLive());
    unitInput.addEventListener('paste', () => window.setTimeout(() => this.validateUnitLive(), 0));

    document.getElementById('unitForm').addEventListener('submit', (event) => {
      event.preventDefault();
      this.calculateRoute();
    });

    document.getElementById('clearUnitButton').addEventListener('click', () => this.clearUnitInput());
    document.getElementById('newSearchButton').addEventListener('click', () => this.openUnitSearch());
    document.getElementById('startOverButton').addEventListener('click', () => this.startOver());
    document.getElementById('replayAudio').addEventListener('click', () => this.replayRouteAudio());
    document.getElementById('stopAudio').addEventListener('click', () => this.speech.cancel());
    document.getElementById('fitMapButton').addEventListener('click', () => this.mapRenderer.fit());

    document.getElementById('audioToggle').addEventListener('click', () => this.toggleAudio());
    document.getElementById('contrastToggle').addEventListener('click', () => this.toggleContrast());
    document.getElementById('textSizeToggle').addEventListener('click', () => this.toggleTextSize());

    window.setInterval(() => this.updateOfficeClock(), 30_000);
  }

  applyPreferences() {
    document.body.classList.toggle('high-contrast', this.preferences.highContrast);
    document.body.classList.toggle('large-text', this.preferences.largeText);
    this.speech.setEnabled(this.preferences.audioEnabled);
    this.syncPreferenceButtons();
  }

  syncPreferenceButtons() {
    const audio = document.getElementById('audioToggle');
    const contrast = document.getElementById('contrastToggle');
    const textSize = document.getElementById('textSizeToggle');

    audio.setAttribute('aria-pressed', String(this.preferences.audioEnabled));
    audio.querySelector('span[aria-hidden]').textContent = this.preferences.audioEnabled ? '🔊' : '🔇';
    audio.querySelector('.sr-only').textContent = `Spoken guidance is ${this.preferences.audioEnabled ? 'on' : 'off'}`;

    contrast.setAttribute('aria-pressed', String(this.preferences.highContrast));
    contrast.querySelector('.sr-only').textContent = `High contrast is ${this.preferences.highContrast ? 'on' : 'off'}`;

    textSize.setAttribute('aria-pressed', String(this.preferences.largeText));
    textSize.querySelector('.sr-only').textContent = `Large text is ${this.preferences.largeText ? 'on' : 'off'}`;
  }

  saveAndApplyPreferences() {
    savePreferences(this.preferences);
    this.applyPreferences();
  }

  toggleAudio() {
    this.preferences.audioEnabled = !this.preferences.audioEnabled;
    this.saveAndApplyPreferences();
    this.ui.toast(
      `Spoken guidance ${this.preferences.audioEnabled ? 'enabled' : 'disabled'}.`,
      this.preferences.audioEnabled ? 'success' : 'information'
    );
  }

  toggleContrast() {
    this.preferences.highContrast = !this.preferences.highContrast;
    this.saveAndApplyPreferences();
  }

  toggleTextSize() {
    this.preferences.largeText = !this.preferences.largeText;
    this.saveAndApplyPreferences();
  }

  updateOfficeClock() {
    if (!this.config.facility) return;
    this.state.officeStatus = getOfficeStatus(this.config.facility);
    this.ui.setOfficeStatus(this.state.officeStatus);
  }

  processName() {
    const input = document.getElementById('guestName');
    const error = document.getElementById('nameError');
    const rawName = input.value.trim().replace(/\s+/g, ' ');

    if (!rawName) {
      error.textContent = 'Please provide your name to continue.';
      input.focus();
      this.ui.announce(error.textContent);
      return;
    }

    const safeName = titleCaseWords(rawName);
    this.state.guestName = safeName;
    error.textContent = '';
    document.getElementById('guestGreeting').textContent = safeName;
    this.ui.showStep('step-location', 'location');
    this.speech.speak(`Hello ${safeName}. Are you currently at Dymon Storage, 323 Coventry Road?`);
  }

  confirmFacility(isAtFacility) {
    const mapsPanel = document.getElementById('mapsPanel');
    if (!isAtFacility) {
      mapsPanel.classList.remove('hidden');
      mapsPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      this.ui.announce('A Google Maps link is now available.');
      return;
    }

    mapsPanel.classList.add('hidden');
    this.renderStartingPointStep();
  }

  renderStartingPointStep() {
    this.updateOfficeClock();
    const isOpen = this.state.officeStatus.isOpen;
    const facility = this.config.facility;
    const points = facility.startingPoints.filter((point) => (
      isOpen ? point.availableWhenOpen : point.availableWhenClosed
    ));

    document.getElementById('hoursModeLabel').textContent = isOpen
      ? 'Office-hours access'
      : 'After-hours access';
    document.getElementById('startingPointIntro').textContent = isOpen
      ? 'The office is open. Choose the location that best matches where you are standing.'
      : 'The office is closed. Read the access notes, then choose your current location.';

    const afterHoursPanel = document.getElementById('afterHoursPanel');
    afterHoursPanel.classList.toggle('hidden', isOpen);
    if (!isOpen) this.ui.renderList('afterHoursList', facility.afterHoursInstructions);

    this.ui.renderStartingPoints(points, (point) => this.selectStartingPoint(point));
    this.ui.showStep('step-starting-point', 'starting-point');

    const modeMessage = isOpen
      ? 'The office is open. Please choose your current location.'
      : 'The office is closed. Please review the after-hours access instructions and choose your current location.';
    this.speech.speak(modeMessage);
  }

  selectStartingPoint(point) {
    this.state.startingPoint = point;
    document.getElementById('selectedPointSummary').textContent = `Starting from: ${point.title}`;
    this.ui.renderList('preparationList', point.instructions);
    this.ui.renderList('washroomList', this.config.facility.washrooms);
    this.accessAnimator.render(this.config.facility.accessJourneyMap, point);
    this.renderAccessSpecialNotice(point);
    this.ui.showStep('step-preparation', 'starting-point');
    this.speech.speak(`Starting from ${point.shortTitle}. ${point.instructions.join(' ')}`);
  }

  renderAccessSpecialNotice(point) {
    const notice = document.getElementById('accessSpecialNotice');
    const isLoadingDock = point.id === 'loading-dock-approach';

    notice.classList.toggle('hidden', !isLoadingDock);
    if (!isLoadingDock) {
      notice.replaceChildren();
      return;
    }

    notice.innerHTML = `
      <div class="notice-icon" aria-hidden="true">☎</div>
      <div>
        <h3>Side-gate access requires staff</h3>
        <p>The side vehicle gate is closed by default. Stop at the approved call point and contact the front office. Wait for an office associate or authorized staff member to open the gate before driving toward the loading dock.</p>
      </div>
    `;
  }

  openUnitSearch() {
    this.speech.cancel();
    this.clearUnitInput({ focus: false });
    this.renderRecentSearches();
    this.ui.showStep('step-unit', 'unit');
    document.getElementById('unitInput').focus();
  }

  validateUnitLive() {
    const input = document.getElementById('unitInput');
    const error = document.getElementById('unitError');
    const correction = document.getElementById('unitCorrection');
    const clearButton = document.getElementById('clearUnitButton');
    const calculateButton = document.getElementById('calculateButton');

    const result = evaluateUnitInput(input.value, this.config.unitRules, { final: false });

    if (result.shouldClear) {
      input.value = '';
      this.state.currentUnitResult = null;
      error.textContent = result.message;
      correction.textContent = '';
      clearButton.classList.add('hidden');
      calculateButton.disabled = true;
      this.renderUnitAccessPreview(result);
      this.ui.toast(result.message, 'error');
      this.ui.announce(result.message);
      return;
    }

    if (input.value !== result.displayValue) input.value = result.displayValue;
    clearButton.classList.toggle('hidden', !input.value);
    this.state.currentUnitResult = result.status === 'valid' ? result : null;
    calculateButton.disabled = result.status !== 'valid';
    error.textContent = result.status === 'invalid' ? result.message : '';
    correction.textContent = result.status === 'valid' && result.corrected ? result.message : '';
    this.renderUnitAccessPreview(result);

    if (result.status === 'valid') {
      const floorText = result.unit.isMini ? 'ground-floor mini-unit area' : `Floor ${result.unit.floor}`;
      this.ui.announce(`${result.normalized} is valid and will route to the ${floorText}.`);
    }
  }

  renderUnitAccessPreview(result) {
    const preview = document.getElementById('unitAccessPreview');
    if (result.status !== 'valid' || !result.unit) {
      preview.classList.add('hidden');
      preview.replaceChildren();
      return;
    }

    const unit = result.unit;
    let icon = '↕';
    let title = `Proceed to Floor ${unit.floor}`;
    let message = `Use the elevator and follow the highlighted route to ${unit.id}.`;

    if (unit.isMini && unit.accessZone === 'outside-gate') {
      icon = '✓';
      title = 'No secured Floor 1 gate code required';
      message = `${unit.id} is in the DM101–DM106 mini-unit group outside the secured Floor 1 entrance near the elevator lobby. Mini units are stacked in top-and-bottom pairs: the odd-numbered DM unit is on top and the next even-numbered DM unit is directly below it.`;
    } else if (unit.isMini) {
      icon = '#';
      title = 'Use the physical Floor 1 keypad';
      message = `${unit.id} is in the DM107–DM113 front row inside the secured ground-floor doors. At the front keypad immediately before the M Street secured doors, enter your five-digit access code followed by the # key. Mini units are stacked in top-and-bottom pairs, so there is no left-or-right odd/even side instruction for DM units. Never type the code into this website.`;
    } else if (unit.floor === 1) {
      icon = '#';
      title = 'Use the physical Floor 1 keypad';
      message = `${unit.id} is a secured ground-floor unit. At the front keypad immediately before the M Street secured doors, enter your five-digit access code followed by the # key. When the doors open, begin the highlighted route from M Street.`;
    } else {
      icon = '2';
      title = 'Take the elevator to Floor 2';
      message = `${unit.id} is on Floor 2. Use either of the two elevators. The Floor 2 DM mini-unit area is located before the elevators; regular Floor 2 rows begin from the elevator lobby. A second ground-floor keypad entry is not required.`;
    }

    preview.innerHTML = `
      <div class="unit-access-icon" aria-hidden="true">${icon}</div>
      <div>
        <span class="step-kicker">Access check</span>
        <h3>${title}</h3>
        <p>${message}</p>
      </div>
    `;
    preview.classList.remove('hidden');
  }

  clearUnitInput({ focus = true } = {}) {
    const input = document.getElementById('unitInput');
    input.value = '';
    document.getElementById('unitError').textContent = '';
    document.getElementById('unitCorrection').textContent = '';
    document.getElementById('clearUnitButton').classList.add('hidden');
    document.getElementById('calculateButton').disabled = true;
    document.getElementById('unitAccessPreview').classList.add('hidden');
    document.getElementById('unitAccessPreview').replaceChildren();
    this.state.currentUnitResult = null;
    if (focus) input.focus();
  }

  async calculateRoute() {
    const input = document.getElementById('unitInput');
    const result = evaluateUnitInput(input.value, this.config.unitRules, { final: true });

    if (result.status !== 'valid') {
      document.getElementById('unitError').textContent = result.message;
      this.ui.announce(result.message);
      input.focus();
      return;
    }

    this.state.currentUnitResult = result;
    this.ui.showStep('step-calculating', 'route');
    await this.animateCalculation();

    try {
      const unit = result.unit;
      const floorData = this.config.floors.get(unit.floor);
      if (!floorData) throw new Error(`Floor ${unit.floor} is not configured.`);

      const baseGraph = buildFloorGraph(floorData);
      const { graph, startNodeId, destinationNodeId, destination } = graphWithUnitDestination(baseGraph, unit);
      const route = dijkstra(graph, startNodeId, destinationNodeId);
      if (!route) throw new Error(`No walkable route was found to ${unit.id}.`);

      const instructionSet = createRouteInstructions(route, graph, unit, destination);
      this.state.currentRoute = {
        unit,
        graph,
        startNodeId,
        destinationNodeId,
        destination,
        route,
        instructionSet
      };
      this.state.speechText = `${this.state.guestName}, ${instructionSet.speechText}`;

      rememberUnit(unit.id);
      this.renderRoute();
      this.speech.speak(this.state.speechText);
    } catch (error) {
      console.error(error);
      this.ui.showStep('step-unit', 'unit');
      document.getElementById('unitError').textContent = error.message;
      this.ui.toast(error.message, 'error', 7000);
    }
  }

  async animateCalculation() {
    const status = document.getElementById('calculationStatus');
    const progress = document.getElementById('calculationProgress');
    const stages = [
      ['Validating the unit and selecting its floor.', 22],
      ['Loading corridor nodes and intersections.', 46],
      ['Running Dijkstra shortest-path calculation.', 76],
      ['Converting the graph path into spoken directions.', 100]
    ];

    for (const [message, percent] of stages) {
      status.textContent = message;
      progress.style.width = `${percent}%`;
      await wait(260);
    }
  }

  renderRoute() {
    const current = this.state.currentRoute;
    const { unit, graph, destinationNodeId, destination, route, instructionSet } = current;

    document.getElementById('routeUnit').textContent = unit.id;
    document.getElementById('destinationUnit').textContent = unit.id;
    document.getElementById('floorBadge').textContent = unit.isMini
      ? 'Ground-floor mini unit'
      : graph.floorData.displayName;
    document.getElementById('routeSummary').textContent = instructionSet.summary;
    document.getElementById('mapFloorTitle').textContent = `${graph.floorData.displayName} map`;
    document.getElementById('routeDistance').textContent = formatDistance(route.distance);
    document.getElementById('routeNodeCount').textContent = String(route.nodeIds.length);

    this.ui.renderDirections(instructionSet.directions);
    document.getElementById('parityNotice').innerHTML = `
      <div class="notice-icon" aria-hidden="true">↔</div>
      <div>
        <h3>${instructionSet.parity.parity === 'even' ? `Even unit: look ${instructionSet.parity.side}` : `Odd unit: look ${instructionSet.parity.side}`}</h3>
        <p>${instructionSet.parity.text}</p>
      </div>
    `;

    this.mapRenderer.render(graph, route, destinationNodeId, unit, destination);
    this.ui.showStep('step-route', 'route');
    this.ui.announce(`Shortest route to ${unit.id} is displayed and spoken guidance has started.`);
  }

  replayRouteAudio() {
    if (!this.state.speechText) return;
    if (!this.preferences.audioEnabled) {
      this.ui.toast('Turn spoken guidance on using the speaker button first.', 'warning');
      return;
    }
    this.speech.speak(this.state.speechText);
  }

  renderRecentSearches() {
    this.ui.renderRecentSearches(readRecentUnits(), (unit) => {
      document.getElementById('unitInput').value = unit;
      this.validateUnitLive();
      document.getElementById('unitInput').focus();
    });
  }

  startOver() {
    this.speech.cancel();
    this.state.guestName = '';
    this.state.startingPoint = null;
    this.state.currentUnitResult = null;
    this.state.currentRoute = null;
    this.state.speechText = '';
    document.getElementById('guestName').value = '';
    document.getElementById('nameError').textContent = '';
    document.getElementById('mapsPanel').classList.add('hidden');
    this.clearUnitInput({ focus: false });
    this.ui.showStep('step-welcome', 'welcome');
    document.getElementById('guestName').focus();
  }

  applyQueryParameters() {
    const params = new URLSearchParams(window.location.search);
    const start = params.get('start');
    const unit = params.get('unit');

    if (start) {
      const point = this.config.facility.startingPoints.find((item) => item.id === start);
      if (point) this.state.startingPoint = point;
    }

    if (unit) {
      document.getElementById('unitInput').value = unit;
      this.validateUnitLive();
    }
  }
}

const app = new CoventryNavigatorApp();
app.start();
