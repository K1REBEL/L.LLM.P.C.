/**
 * L.LLM.P.C. Interactive UI Controller
 * Manages synced 3-mode hardware configuration (Simple / Hybrid / Power),
 * Lab Light / Silicon Dark theme switching, URL-hash rig sharing,
 * live performance summary, stacked memory bar, and expandable model matrix.
 */

import {
  ALL_DISCRETE_GPUS,
  APPLE_SOCS,
  BACKENDS,
  CPU_PROFILES,
  DISCRETE_GPUS,
  INTERCONNECTS,
  PLATFORMS,
  QUICK_RIG_PRESETS,
  RAM_TIERS,
  UNIFIED_APUS,
} from '../data/hardware.js';
import {
  CONTEXT_STEPS,
  KV_CACHE_QUANTS,
  MODELS,
  QUANTIZATIONS,
} from '../data/models.js';
import {
  calculateHardwareSummary,
  evaluateModel,
  evaluateQuantComparison,
  findHardwarePreset,
  findRamTier,
  resolveHardwareCapabilities,
} from '../engine/calculator.js';

// ============================================================================
// Application State
// ============================================================================

const state = {
  mode: 'hybrid', // 'simple' | 'hybrid' | 'power'
  gpuCatalog: 'featured', // 'featured' | 'passmark'
  passmarkSearch: '',
  passmarkFilter: 'all',
  activePresetId: 'rtx4090_ws',
  filter: 'all',
  search: '',
  sort: 'recommended',
  expandedModelId: 'qwen3-32b',
  customModels: [],
  config: {
    platform: 'discrete',
    gpuId: 'rtx4090',
    socId: 'm4_max_128',
    apuId: 'strix_halo_128',
    cpuProfileId: 'cpu_consumer_ddr5',
    gpuCount: 1,
    vramGB: 24,
    vramBandwidthGBs: 1008,
    gpuTflops: 165,
    unifiedCap: 0.80,
    systemRamGB: 64,
    ramTierId: 'ddr5_dual',
    ramBandwidthGBs: 76,
    interconnectId: 'pcie4',
    quantId: 'Q4_K_M',
    contextLength: 8192,
    kvQuantId: 'fp16',
    backendId: 'llamacpp',
    flashAttention: true,
  },
};

// ============================================================================
// DOM References
// ============================================================================

const el = {
  html: document.documentElement,
  themeLightBtn: document.getElementById('theme-light-btn'),
  themeDarkBtn: document.getElementById('theme-dark-btn'),
  shareRigBtn: document.getElementById('share-rig-btn'),

  configModeBadge: document.getElementById('config-mode-badge'),
  modeBtns: document.querySelectorAll('[data-mode]'),
  presetChips: document.getElementById('preset-chips'),
  platformGrid: document.getElementById('platform-grid'),

  hardwarePresetLabel: document.getElementById('hardware-preset-label'),
  hardwareSelectWrap: document.getElementById('hardware-select-wrap'),
  hardwarePresetSelect: document.getElementById('hardware-preset-select'),
  gpuCatalogSwitch: document.getElementById('gpu-catalog-switch'),
  catalogFeaturedBtn: document.getElementById('catalog-featured-btn'),
  catalogPassmarkBtn: document.getElementById('catalog-passmark-btn'),
  passmarkPowerBadge: document.getElementById('passmark-power-badge'),
  passmarkPicker: document.getElementById('passmark-picker'),
  passmarkSearch: document.getElementById('passmark-search'),
  passmarkFilters: document.getElementById('passmark-filters'),
  passmarkMatchCount: document.getElementById('passmark-match-count'),
  passmarkList: document.getElementById('passmark-list'),
  gpuBenchmarkStrip: document.getElementById('gpu-benchmark-strip'),
  gpuBenchmarkStats: document.getElementById('gpu-benchmark-stats'),
  simpleRamField: document.getElementById('simple-ram-field'),
  simpleRamSelect: document.getElementById('simple-ram-select'),

  hybridControls: document.getElementById('hybrid-controls'),
  powerControls: document.getElementById('power-controls'),
  simpleModeHint: document.getElementById('simple-mode-hint'),

  vramField: document.getElementById('vram-field'),
  vramLabel: document.getElementById('vram-label'),
  vramInput: document.getElementById('vram-input'),
  vramSlider: document.getElementById('vram-slider'),

  bandwidthField: document.getElementById('bandwidth-field'),
  bandwidthLabel: document.getElementById('bandwidth-label'),
  bandwidthInput: document.getElementById('bandwidth-input'),
  bandwidthSlider: document.getElementById('bandwidth-slider'),

  sysramField: document.getElementById('sysram-field'),
  sysramValue: document.getElementById('sysram-value'),
  sysramSlider: document.getElementById('sysram-slider'),

  gpucountField: document.getElementById('gpucount-field'),
  gpucountValue: document.getElementById('gpucount-value'),
  gpucountSlider: document.getElementById('gpucount-slider'),

  quantSelect: document.getElementById('quant-select'),
  quantBpwLabel: document.getElementById('quant-bpw-label'),
  contextSlider: document.getElementById('context-slider'),
  contextValue: document.getElementById('context-value'),

  interconnectField: document.getElementById('interconnect-field'),
  interconnectSelect: document.getElementById('interconnect-select'),
  ramtierField: document.getElementById('ramtier-field'),
  ramtierSelect: document.getElementById('ramtier-select'),
  unifiedcapField: document.getElementById('unifiedcap-field'),
  unifiedcapSlider: document.getElementById('unifiedcap-slider'),
  unifiedcapValue: document.getElementById('unifiedcap-value'),
  tflopsField: document.getElementById('tflops-field'),
  tflopsSlider: document.getElementById('tflops-slider'),
  tflopsValue: document.getElementById('tflops-value'),
  kvquantSelect: document.getElementById('kvquant-select'),
  backendSelect: document.getElementById('backend-select'),
  flashAttnToggle: document.getElementById('flash-attn-toggle'),

  summaryTierPill: document.getElementById('summary-tier-pill'),
  summaryPoolMeta: document.getElementById('summary-pool-meta'),
  kpiBandwidth: document.getElementById('kpi-bandwidth'),
  kpiBandwidthSub: document.getElementById('kpi-bandwidth-sub'),
  kpiMaxModel: document.getElementById('kpi-max-model'),
  kpiMaxModelSub: document.getElementById('kpi-max-model-sub'),
  kpiBottleneck: document.getElementById('kpi-bottleneck'),
  kpiBottleneckSub: document.getElementById('kpi-bottleneck-sub'),

  focusModelName: document.getElementById('focus-model-name'),
  focusModelQuant: document.getElementById('focus-model-quant'),
  memoryTotals: document.getElementById('memory-totals'),
  segWeights: document.getElementById('seg-weights'),
  segKv: document.getElementById('seg-kv'),
  segOverhead: document.getElementById('seg-overhead'),
  segOffload: document.getElementById('seg-offload'),
  memoryLegend: document.getElementById('memory-legend'),

  matrixCount: document.getElementById('matrix-count'),
  filterPills: document.querySelectorAll('[data-filter]'),
  modelSearch: document.getElementById('model-search'),
  modelSort: document.getElementById('model-sort'),
  toggleCustomModelBtn: document.getElementById('toggle-custom-model-btn'),
  customModelDrawer: document.getElementById('custom-model-drawer'),
  customName: document.getElementById('custom-name'),
  customTotalB: document.getElementById('custom-total-b'),
  customActiveB: document.getElementById('custom-active-b'),
  customArch: document.getElementById('custom-arch'),
  modelList: document.getElementById('model-list'),
  toast: document.getElementById('toast'),
};

// ============================================================================
// Formatting Helpers
// ============================================================================

function formatInt(n) {
  return Math.round(n).toLocaleString('en-US');
}

function formatContext(tokens) {
  if (tokens >= 1024) {
    const k = Math.round(tokens / 1024);
    return `${k}K`;
  }
  return `${tokens}`;
}

function formatTtft(ms) {
  if (!ms || !Number.isFinite(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function formatSpeed(tokS, fitType) {
  if (fitType === 'wont_fit' || tokS <= 0) return '—';
  if (tokS >= 100) return Math.round(tokS).toString();
  return tokS.toFixed(1);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function updateSliderFill(slider) {
  const min = Number(slider.min) || 0;
  const max = Number(slider.max) || 100;
  const val = Number(slider.value) || 0;
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  slider.style.setProperty('--slider-pct', `${Math.max(0, Math.min(100, pct))}%`);
}

let toastTimer = null;
function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('visible'), 2400);
}

// ============================================================================
// Theme Management
// ============================================================================

function applyTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  el.html.setAttribute('data-theme', normalized);
  el.themeLightBtn.classList.toggle('active', normalized === 'light');
  el.themeLightBtn.setAttribute('aria-pressed', String(normalized === 'light'));
  el.themeDarkBtn.classList.toggle('active', normalized === 'dark');
  el.themeDarkBtn.setAttribute('aria-pressed', String(normalized === 'dark'));
  try {
    localStorage.setItem('llmpc_theme', normalized);
  } catch {
    // Ignore storage quota / sandbox restrictions
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem('llmpc_theme');
  } catch {
    saved = null;
  }
  if (saved === 'light' || saved === 'dark') {
    applyTheme(saved);
  } else {
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }
}

// ============================================================================
// URL Hash Serialization (Share Rig)
// ============================================================================

function serializeConfigToHash() {
  const c = state.config;
  const params = new URLSearchParams();
  params.set('m', state.mode);
  params.set('p', c.platform);
  if (c.platform === 'discrete') {
    params.set('gpu', c.gpuId);
    params.set('n', String(c.gpuCount));
    params.set('vram', String(c.vramGB));
    params.set('bw', String(c.vramBandwidthGBs));
    params.set('ram', String(c.systemRamGB));
    params.set('rt', c.ramTierId);
    params.set('ic', c.interconnectId);
  } else if (c.platform === 'apple') {
    params.set('soc', c.socId);
    params.set('vram', String(c.vramGB));
    params.set('bw', String(c.vramBandwidthGBs));
    params.set('cap', String(Math.round(c.unifiedCap * 100)));
  } else if (c.platform === 'apu') {
    params.set('apu', c.apuId);
    params.set('vram', String(c.vramGB));
    params.set('bw', String(c.vramBandwidthGBs));
    params.set('cap', String(Math.round(c.unifiedCap * 100)));
  } else {
    params.set('cpu', c.cpuProfileId);
    params.set('ram', String(c.systemRamGB));
    params.set('rt', c.ramTierId);
  }
  params.set('q', c.quantId);
  params.set('ctx', String(c.contextLength));
  params.set('kv', c.kvQuantId);
  params.set('be', c.backendId);
  params.set('fa', c.flashAttention ? '1' : '0');
  return `#${params.toString()}`;
}

function hydrateFromHash() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return;
  const params = new URLSearchParams(raw);
  const c = state.config;

  const mode = params.get('m');
  if (mode === 'simple' || mode === 'hybrid' || mode === 'power') {
    state.mode = mode;
  }

  const platform = params.get('p');
  if (platform && PLATFORMS[platform]) {
    c.platform = platform;
    state.activePresetId = null;
  }

  if (params.get('gpu')) {
    c.gpuId = params.get('gpu');
    const preset = findHardwarePreset('discrete', c.gpuId);
    if (preset) {
      c.vramGB = preset.vramGB;
      c.vramBandwidthGBs = preset.bandwidthGBs;
      c.gpuTflops = preset.fp16Tflops;
      if (!preset.featured) {
        state.gpuCatalog = 'passmark';
      }
    }
  }
  if (params.get('soc')) {
    c.socId = params.get('soc');
    const preset = findHardwarePreset('apple', c.socId);
    if (preset) {
      c.vramGB = preset.vramGB;
      c.vramBandwidthGBs = preset.bandwidthGBs;
      c.gpuTflops = preset.fp16Tflops;
      c.unifiedCap = preset.defaultCap;
    }
  }
  if (params.get('apu')) {
    c.apuId = params.get('apu');
    const preset = findHardwarePreset('apu', c.apuId);
    if (preset) {
      c.vramGB = preset.vramGB;
      c.vramBandwidthGBs = preset.bandwidthGBs;
      c.gpuTflops = preset.fp16Tflops;
      c.unifiedCap = preset.defaultCap;
    }
  }
  if (params.get('cpu')) c.cpuProfileId = params.get('cpu');

  if (params.get('n')) c.gpuCount = Math.max(1, Math.min(8, Number(params.get('n')) || 1));
  if (params.get('vram')) c.vramGB = Math.max(4, Math.min(512, Number(params.get('vram')) || c.vramGB));
  if (params.get('bw')) c.vramBandwidthGBs = Math.max(40, Math.min(4000, Number(params.get('bw')) || c.vramBandwidthGBs));
  if (params.get('ram')) c.systemRamGB = Math.max(8, Math.min(512, Number(params.get('ram')) || c.systemRamGB));
  if (params.get('cap')) c.unifiedCap = Math.max(0.6, Math.min(0.9, (Number(params.get('cap')) || 80) / 100));

  if (params.get('rt')) {
    const rt = findRamTier(params.get('rt'));
    c.ramTierId = rt.id;
    c.ramBandwidthGBs = rt.bandwidthGBs;
  }
  if (params.get('ic') && INTERCONNECTS.some((i) => i.id === params.get('ic'))) {
    c.interconnectId = params.get('ic');
  }
  if (params.get('q') && QUANTIZATIONS.some((q) => q.id === params.get('q'))) {
    c.quantId = params.get('q');
  }
  if (params.get('ctx')) {
    const ctx = Number(params.get('ctx'));
    if (CONTEXT_STEPS.includes(ctx)) c.contextLength = ctx;
  }
  if (params.get('kv') && KV_CACHE_QUANTS.some((k) => k.id === params.get('kv'))) {
    c.kvQuantId = params.get('kv');
  }
  if (params.get('be') && BACKENDS.some((b) => b.id === params.get('be'))) {
    c.backendId = params.get('be');
  }
  if (params.get('fa')) {
    c.flashAttention = params.get('fa') !== '0';
  }
}

// ============================================================================
// Static Dropdown & Chip Population
// ============================================================================

function populateStaticOptions() {
  // Dynamic GPU catalog tab counts
  el.catalogFeaturedBtn.textContent = `Featured (${DISCRETE_GPUS.length})`;
  el.catalogPassmarkBtn.textContent = `PassMark List (${ALL_DISCRETE_GPUS.length})`;
  el.passmarkPowerBadge.textContent = `PassMark List (${ALL_DISCRETE_GPUS.length})`;

  // Quick Rig Presets
  el.presetChips.innerHTML = QUICK_RIG_PRESETS.map(
    (p) =>
      `<button type="button" class="preset-chip" data-preset-id="${p.id}" title="${escapeHtml(p.sublabel)}">${escapeHtml(p.label)}</button>`
  ).join('');

  // Platform Architecture Grid
  el.platformGrid.innerHTML = Object.values(PLATFORMS)
    .map(
      (p) =>
        `<button type="button" class="platform-btn" data-platform-id="${p.id}">${escapeHtml(p.shortLabel)}</button>`
    )
    .join('');

  // Quantizations
  el.quantSelect.innerHTML = QUANTIZATIONS.map(
    (q) => `<option value="${q.id}">${escapeHtml(q.label)} — ${escapeHtml(q.shortDesc)}</option>`
  ).join('');

  // Interconnects
  el.interconnectSelect.innerHTML = INTERCONNECTS.map(
    (i) => `<option value="${i.id}">${escapeHtml(i.label)}</option>`
  ).join('');

  // RAM Tiers
  el.ramtierSelect.innerHTML = RAM_TIERS.map(
    (r) => `<option value="${r.id}">${escapeHtml(r.label)}</option>`
  ).join('');

  // KV Cache Quants
  el.kvquantSelect.innerHTML = KV_CACHE_QUANTS.map(
    (k) => `<option value="${k.id}">${escapeHtml(k.label)}</option>`
  ).join('');

  // Backends
  el.backendSelect.innerHTML = BACKENDS.map(
    (b) => `<option value="${b.id}">${escapeHtml(b.label)}</option>`
  ).join('');
}

function populateHardwarePresetSelect() {
  const p = state.config.platform;
  if (p === 'discrete') {
    el.hardwarePresetLabel.textContent = 'GPU Model';
    const groups = { NVIDIA: [], AMD: [], Intel: [] };
    DISCRETE_GPUS.forEach((g) => groups[g.vendor].push(g));

    // If the currently selected GPU came from the PassMark list and isn't in Featured, pin it at top
    const activeGpu = findHardwarePreset('discrete', state.config.gpuId);
    const extraGroup = activeGpu && !activeGpu.featured
      ? `<optgroup label="Selected from PassMark List"><option value="${activeGpu.id}">${escapeHtml(activeGpu.name)} (${activeGpu.vramGB} GB · ${activeGpu.bandwidthGBs} GB/s)</option></optgroup>`
      : '';

    el.hardwarePresetSelect.innerHTML =
      extraGroup +
      Object.entries(groups)
        .map(
          ([vendor, list]) =>
            `<optgroup label="${vendor}">${list
              .map(
                (g) =>
                  `<option value="${g.id}">${escapeHtml(g.name)} (${g.vramGB} GB · ${g.bandwidthGBs} GB/s)</option>`
              )
              .join('')}</optgroup>`
        )
        .join('');
    el.hardwarePresetSelect.value = state.config.gpuId;
  } else if (p === 'apple') {
    el.hardwarePresetLabel.textContent = 'Apple Silicon Chip';
    el.hardwarePresetSelect.innerHTML = APPLE_SOCS.map(
      (s) => `<option value="${s.id}">${escapeHtml(s.name)} — ${s.bandwidthGBs} GB/s</option>`
    ).join('');
    el.hardwarePresetSelect.value = state.config.socId;
  } else if (p === 'apu') {
    el.hardwarePresetLabel.textContent = 'Unified APU / AI Mini';
    el.hardwarePresetSelect.innerHTML = UNIFIED_APUS.map(
      (a) => `<option value="${a.id}">${escapeHtml(a.name)} — ${a.bandwidthGBs} GB/s</option>`
    ).join('');
    el.hardwarePresetSelect.value = state.config.apuId;
  } else {
    el.hardwarePresetLabel.textContent = 'CPU Class';
    el.hardwarePresetSelect.innerHTML = CPU_PROFILES.map(
      (c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`
    ).join('');
    el.hardwarePresetSelect.value = state.config.cpuProfileId;
  }
}

function renderPassmarkList() {
  const q = state.passmarkSearch.trim().toLowerCase();
  const f = state.passmarkFilter;

  const filtered = ALL_DISCRETE_GPUS.filter((g) => {
    if (f !== 'all') {
      if (f === 'NVIDIA' || f === 'AMD' || f === 'Intel') {
        if (g.vendor !== f) return false;
      } else if (g.category !== f) {
        return false;
      }
    }
    if (q) {
      const hay = `${g.name} ${g.vendor} ${g.category} ${g.vramGB}gb`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  el.passmarkMatchCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'GPU' : 'GPUs'}`;

  if (filtered.length === 0) {
    el.passmarkList.innerHTML = `<div class="pm-empty">No video cards match "${escapeHtml(state.passmarkSearch)}".</div>`;
    return;
  }

  el.passmarkList.innerHTML = filtered
    .map((g) => {
      const selected = g.id === state.config.gpuId;
      return `
        <button type="button" class="pm-gpu-item ${selected ? 'selected' : ''}" role="option" aria-selected="${selected}" data-pm-gpu-id="${g.id}">
          <div class="pm-gpu-main">
            <span class="pm-gpu-name">${escapeHtml(g.name)}</span>
            <span class="pm-gpu-specs">
              <span>${g.vramGB} GB</span>
              <span>·</span>
              <span>${g.bandwidthGBs} GB/s</span>
              <span>·</span>
              <span>${escapeHtml(g.category)}</span>
            </span>
          </div>
          <div class="pm-gpu-score">
            <span class="pm-g3d-val">${formatInt(g.g3dMark)}</span>
            <span class="pm-g3d-lbl">G3D</span>
          </div>
        </button>
      `;
    })
    .join('');
}

function updateGpuBenchmarkStrip() {
  const isDiscrete = state.config.platform === 'discrete';
  el.gpuBenchmarkStrip.hidden = !isDiscrete;
  if (!isDiscrete) return;

  const gpu = findHardwarePreset('discrete', state.config.gpuId);
  if (!gpu) {
    el.gpuBenchmarkStrip.hidden = true;
    return;
  }
  const parts = [`G3D: ${formatInt(gpu.g3dMark)}`];
  if (gpu.computeScore) parts.push(`Compute: ${formatInt(gpu.computeScore)}`);
  parts.push(gpu.category);
  el.gpuBenchmarkStats.textContent = parts.join(' · ');
}

// ============================================================================
// Sync Configurator Controls to State
// ============================================================================

function syncConfiguratorUI() {
  const c = state.config;
  const mode = state.mode;
  const isSimple = mode === 'simple';
  const isPower = mode === 'power';
  const isUnified = c.platform === 'apple' || c.platform === 'apu';
  const isDiscrete = c.platform === 'discrete';
  const isCpuOnly = c.platform === 'cpu';

  // Mode buttons & badge
  const modeLabels = { simple: 'Simple', hybrid: 'Hybrid', power: 'Power User' };
  el.configModeBadge.textContent = modeLabels[mode];
  el.modeBtns.forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  // Preset chips active highlight
  el.presetChips.querySelectorAll('.preset-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.presetId === state.activePresetId);
  });

  // Platform buttons active highlight
  el.platformGrid.querySelectorAll('.platform-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.platformId === c.platform);
  });

  // GPU Catalog Switcher & Picker Visibility (Discrete GPU only)
  // Power mode drops the Featured section and opens the full searchable PassMark catalog directly.
  const usePassmark = isDiscrete && (isPower || state.gpuCatalog === 'passmark');
  el.gpuCatalogSwitch.hidden = !isDiscrete || isPower;
  el.passmarkPowerBadge.hidden = !(isDiscrete && isPower);
  el.catalogFeaturedBtn.classList.toggle('active', !usePassmark);
  el.catalogFeaturedBtn.setAttribute('aria-selected', String(!usePassmark));
  el.catalogPassmarkBtn.classList.toggle('active', usePassmark);
  el.catalogPassmarkBtn.setAttribute('aria-selected', String(usePassmark));
  el.hardwareSelectWrap.hidden = usePassmark;
  el.passmarkPicker.hidden = !usePassmark;

  populateHardwarePresetSelect();
  if (usePassmark) {
    renderPassmarkList();
  }
  updateGpuBenchmarkStrip();

  // Mode visibility
  el.hybridControls.hidden = isSimple;
  el.powerControls.hidden = !isPower;
  el.simpleModeHint.hidden = !isSimple;
  el.simpleRamField.hidden = !(isSimple && (isDiscrete || isCpuOnly));

  if (!el.simpleRamField.hidden) {
    // Select closest option in Simple RAM dropdown
    const options = Array.from(el.simpleRamSelect.options).map((o) => Number(o.value));
    const closest = options.reduce((prev, curr) =>
      Math.abs(curr - c.systemRamGB) < Math.abs(prev - c.systemRamGB) ? curr : prev
    );
    el.simpleRamSelect.value = String(closest);
  }

  // Platform-specific visibility within Hybrid & Power
  el.vramField.hidden = isCpuOnly;
  el.bandwidthField.hidden = isCpuOnly;
  el.sysramField.hidden = isUnified;
  el.gpucountField.hidden = !isDiscrete;

  el.vramLabel.textContent = isUnified ? 'Unified Memory Pool' : 'VRAM (per GPU)';
  el.vramSlider.max = isUnified ? '512' : '96';
  el.vramSlider.step = isUnified ? '8' : '2';
  el.vramInput.value = String(c.vramGB);
  el.vramSlider.value = String(Math.min(Number(el.vramSlider.max), c.vramGB));
  updateSliderFill(el.vramSlider);

  el.bandwidthLabel.textContent = isUnified ? 'Unified Bandwidth' : 'GPU VRAM Bandwidth';
  el.bandwidthInput.value = String(c.vramBandwidthGBs);
  el.bandwidthSlider.value = String(Math.min(3400, c.vramBandwidthGBs));
  updateSliderFill(el.bandwidthSlider);

  el.sysramSlider.value = String(c.systemRamGB);
  el.sysramValue.textContent = `${c.systemRamGB} GB`;
  updateSliderFill(el.sysramSlider);

  el.gpucountSlider.value = String(c.gpuCount);
  el.gpucountValue.textContent = `${c.gpuCount}× (${c.gpuCount * c.vramGB} GB)`;
  updateSliderFill(el.gpucountSlider);

  // Quant & Context
  el.quantSelect.value = c.quantId;
  const qObj = QUANTIZATIONS.find((q) => q.id === c.quantId) || QUANTIZATIONS[2];
  el.quantBpwLabel.textContent = qObj.shortDesc;

  const ctxIdx = Math.max(0, CONTEXT_STEPS.indexOf(c.contextLength));
  el.contextSlider.value = String(ctxIdx);
  el.contextValue.textContent = `${formatContext(c.contextLength)} tokens`;
  updateSliderFill(el.contextSlider);

  // Power controls
  el.interconnectField.hidden = !isDiscrete;
  el.interconnectSelect.value = c.interconnectId;

  el.ramtierField.hidden = isUnified;
  el.ramtierSelect.value = c.ramTierId;

  el.unifiedcapField.hidden = !isUnified;
  const capPct = Math.round(c.unifiedCap * 100);
  el.unifiedcapSlider.value = String(capPct);
  el.unifiedcapValue.textContent = `${capPct}% (${Math.round(c.vramGB * c.unifiedCap)} GB usable)`;
  updateSliderFill(el.unifiedcapSlider);

  el.tflopsField.hidden = isCpuOnly;
  el.tflopsSlider.value = String(Math.min(1000, Math.round(c.gpuTflops)));
  el.tflopsValue.textContent = `${Math.round(c.gpuTflops)} TFLOPS`;
  updateSliderFill(el.tflopsSlider);

  el.kvquantSelect.value = c.kvQuantId;
  el.backendSelect.value = c.backendId;
  el.flashAttnToggle.setAttribute('aria-checked', String(c.flashAttention));
}

// ============================================================================
// Render Results (Summary + Memory Bar + Model Matrix)
// ============================================================================

function getAllModels() {
  return [...state.customModels, ...MODELS];
}

function renderSummary(summary) {
  const { hw, focusEval } = summary;

  el.summaryTierPill.textContent = summary.tierName;

  if (hw.isCpuOnly) {
    el.summaryPoolMeta.textContent = `${hw.rawSystemRamGB} GB System RAM (${hw.usableSystemRamGB.toFixed(0)} GB usable)`;
  } else if (hw.isUnified) {
    el.summaryPoolMeta.textContent = `${hw.rawFastMemGB} GB Unified (${hw.usableFastMemGB.toFixed(0)} GB usable GPU pool)`;
  } else {
    const gpuStr = hw.gpuCount > 1 ? `${hw.gpuCount}× ${state.config.vramGB} GB = ${hw.rawFastMemGB} GB VRAM` : `${hw.rawFastMemGB} GB VRAM`;
    el.summaryPoolMeta.textContent = `${gpuStr} · ${hw.rawSystemRamGB} GB System RAM`;
  }

  el.kpiBandwidth.textContent = `${formatInt(hw.peakFastBwGBs)} GB/s`;
  el.kpiBandwidthSub.textContent = `${formatInt(hw.effectiveFastBwGBs)} GB/s effective (${hw.backend.shortLabel})`;

  el.kpiMaxModel.textContent = summary.maxModelLabel;
  el.kpiMaxModelSub.textContent = hw.isCpuOnly
    ? `${summary.smoothOrBetterCount} smooth on CPU`
    : `${summary.fitsCount} of ${summary.totalCount} models fit fast mem`;

  el.kpiBottleneck.textContent = summary.bottleneck;
  el.kpiBottleneckSub.textContent = summary.bottleneckDetail;

  // Stacked Memory Bar for Focused Model
  if (!focusEval) return;
  el.focusModelName.textContent = focusEval.model.name;
  el.focusModelQuant.textContent = `(${focusEval.quant.label} · ${formatContext(focusEval.contextLength)} ctx)`;

  const poolLabel = hw.isCpuOnly ? 'usable RAM' : hw.isUnified ? 'usable unified' : 'usable VRAM';
  const fastPoolGB = hw.isCpuOnly ? hw.usableSystemRamGB : hw.usableFastMemGB;

  if (focusEval.fitType === 'offload') {
    const totalPool = hw.totalUsablePoolGB;
    const onVramGB = Math.min(fastPoolGB, focusEval.totalMemGB);
    const onRamGB = Math.max(0, focusEval.totalMemGB - fastPoolGB);
    // Display bar scaled to fastPool + spilled RAM (or totalPool cap)
    const barScale = Math.max(fastPoolGB, focusEval.totalMemGB * 1.05);
    const wPct = (Math.min(focusEval.weightsGB, onVramGB) / barScale) * 100;
    const kvPct = (Math.min(focusEval.kvCacheGB, Math.max(0, onVramGB - focusEval.weightsGB)) / barScale) * 100;
    const ohPct = (Math.min(focusEval.overheadGB, Math.max(0, onVramGB - focusEval.weightsGB - focusEval.kvCacheGB)) / barScale) * 100;
    const offloadPct = (onRamGB / barScale) * 100;

    el.segWeights.style.width = `${wPct.toFixed(1)}%`;
    el.segKv.style.width = `${kvPct.toFixed(1)}%`;
    el.segOverhead.style.width = `${ohPct.toFixed(1)}%`;
    el.segOffload.style.width = `${offloadPct.toFixed(1)}%`;

    el.memoryTotals.innerHTML = `<strong>${focusEval.totalMemGB.toFixed(1)} GB</strong> (${onVramGB.toFixed(1)} GB VRAM + ${onRamGB.toFixed(1)} GB RAM)`;
    el.memoryLegend.innerHTML = `
      <span class="legend-item"><span class="legend-swatch weights"></span>Weights (${focusEval.weightsGB.toFixed(1)} GB)</span>
      <span class="legend-item"><span class="legend-swatch kv"></span>KV Cache (${focusEval.kvCacheGB.toFixed(2)} GB)</span>
      <span class="legend-item"><span class="legend-swatch overhead"></span>Overhead (${focusEval.overheadGB.toFixed(1)} GB)</span>
      <span class="legend-item"><span class="legend-swatch offload"></span>RAM Offload (${onRamGB.toFixed(1)} GB / ${totalPool.toFixed(0)} GB total)</span>
    `;
  } else if (focusEval.fitType === 'wont_fit') {
    const barScale = focusEval.totalMemGB;
    el.segWeights.style.width = `${((focusEval.weightsGB / barScale) * 100).toFixed(1)}%`;
    el.segKv.style.width = `${((focusEval.kvCacheGB / barScale) * 100).toFixed(1)}%`;
    el.segOverhead.style.width = `${((focusEval.overheadGB / barScale) * 100).toFixed(1)}%`;
    el.segOffload.style.width = '0%';

    el.memoryTotals.innerHTML = `<strong>${focusEval.totalMemGB.toFixed(1)} GB needed</strong> · short by ${focusEval.deficitGB.toFixed(1)} GB`;
    el.memoryLegend.innerHTML = `
      <span class="legend-item"><span class="legend-swatch weights"></span>Weights (${focusEval.weightsGB.toFixed(1)} GB)</span>
      <span class="legend-item"><span class="legend-swatch kv"></span>KV Cache (${focusEval.kvCacheGB.toFixed(2)} GB)</span>
      <span class="legend-item"><span class="legend-swatch overhead"></span>Overhead (${focusEval.overheadGB.toFixed(1)} GB)</span>
      <span class="legend-item" style="color: var(--status-wontfit-ink); font-weight: 600;">Exceeds ${hw.totalUsablePoolGB.toFixed(1)} GB total usable memory</span>
    `;
  } else {
    const freeGB = Math.max(0, fastPoolGB - focusEval.totalMemGB);
    const wPct = (focusEval.weightsGB / fastPoolGB) * 100;
    const kvPct = (focusEval.kvCacheGB / fastPoolGB) * 100;
    const ohPct = (focusEval.overheadGB / fastPoolGB) * 100;

    el.segWeights.style.width = `${wPct.toFixed(1)}%`;
    el.segKv.style.width = `${kvPct.toFixed(1)}%`;
    el.segOverhead.style.width = `${ohPct.toFixed(1)}%`;
    el.segOffload.style.width = '0%';

    el.memoryTotals.innerHTML = `<strong>${focusEval.totalMemGB.toFixed(1)} GB</strong> / ${fastPoolGB.toFixed(1)} GB ${poolLabel}`;
    el.memoryLegend.innerHTML = `
      <span class="legend-item"><span class="legend-swatch weights"></span>Weights (${focusEval.weightsGB.toFixed(1)} GB)</span>
      <span class="legend-item"><span class="legend-swatch kv"></span>KV Cache (${focusEval.kvCacheGB.toFixed(2)} GB)</span>
      <span class="legend-item"><span class="legend-swatch overhead"></span>Overhead (${focusEval.overheadGB.toFixed(1)} GB)</span>
      <span class="legend-item"><span class="legend-swatch free"></span>Free Headroom (${freeGB.toFixed(1)} GB)</span>
    `;
  }
}

function renderModelMatrix(evaluations, hw) {
  const query = state.search.trim().toLowerCase();

  let filtered = evaluations.filter((e) => {
    if (state.filter === 'fits') {
      if (!(e.fitType === 'vram' || e.fitType === 'unified')) return false;
    } else if (state.filter !== 'all') {
      if (!e.model.tags.includes(state.filter)) return false;
    }

    if (query) {
      const hay = `${e.model.name} ${e.model.family} ${e.model.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  // Sort
  filtered.sort((a, b) => {
    if (state.sort === 'speed_desc') return b.decodeTokS - a.decodeTokS;
    if (state.sort === 'params_desc') return b.model.totalParamsB - a.model.totalParamsB;
    if (state.sort === 'params_asc') return a.model.totalParamsB - b.model.totalParamsB;
    if (state.sort === 'mem_asc') return a.totalMemGB - b.totalMemGB;
    // Default 'recommended': best status tier first, then larger capable models within top fitting tiers
    if (a.statusRank !== b.statusRank) return a.statusRank - b.statusRank;
    return b.model.totalParamsB - a.model.totalParamsB;
  });

  el.matrixCount.textContent = `${filtered.length} ${filtered.length === 1 ? 'model' : 'models'}`;

  if (filtered.length === 0) {
    el.modelList.innerHTML = `<div class="empty-state">No models match this filter on your current rig. Try clearing search or selecting <strong>All</strong>.</div>`;
    return;
  }

  el.modelList.innerHTML = filtered
    .map((e) => {
      const isExpanded = state.expandedModelId === e.model.id;
      const fillWidth = Math.min(100, Math.max(4, e.memFillPct));
      const speedText = formatSpeed(e.decodeTokS, e.fitType);
      const paramStr = e.model.isMoE
        ? `${e.model.totalParamsB}B · ${e.model.activeParamsB}B act.`
        : `${e.model.totalParamsB}B`;

      const inspectorHtml = isExpanded ? buildInspectorHtml(e, hw) : '';

      return `
        <div class="model-item ${isExpanded ? 'expanded' : ''}" role="listitem" data-model-item="${escapeHtml(e.model.id)}">
          <button type="button" class="model-row" data-toggle-model="${escapeHtml(e.model.id)}" aria-expanded="${isExpanded}">
            <div class="model-name-cell">
              <div class="model-name-line">
                <svg class="model-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                  <path d="m9 18 6-6-6-6"></path>
                </svg>
                <span class="model-name">${escapeHtml(e.model.name)}</span>
              </div>
              <div class="model-sub">
                <span>${escapeHtml(e.model.family)}</span>
                <span>·</span>
                <span class="mono">${paramStr}</span>
                ${e.model.isMoE ? '<span class="mini-tag moe">MoE</span>' : ''}
                ${e.model.tags.includes('Coding') ? '<span class="mini-tag">Code</span>' : ''}
                ${e.model.isCustom ? '<span class="mini-tag">Custom</span>' : ''}
              </div>
            </div>

            <div class="model-quant">${escapeHtml(e.quant.label)}</div>

            <div class="fit-bar-cell">
              <div class="fit-track">
                <div class="fit-fill ${e.status}" style="width: ${fillWidth.toFixed(0)}%"></div>
              </div>
              <span class="fit-gb-text">${e.totalMemGB.toFixed(1)} GB</span>
            </div>

            <div class="model-speed">
              ${speedText}${speedText !== '—' ? '<span class="unit">tok/s</span>' : ''}
            </div>

            <div class="model-status-cell">
              <span class="status-pill ${e.status}">${escapeHtml(e.statusLabel)}</span>
            </div>
          </button>
          ${inspectorHtml}
        </div>
      `;
    })
    .join('');
}

function buildInspectorHtml(e, hw) {
  const quantEvals = evaluateQuantComparison(e.model, state.config, hw);
  const layerLabel = hw.isCpuOnly
    ? `0 / ${e.totalLayers} GPU (CPU)`
    : `${e.gpuLayers} / ${e.totalLayers} GPU layers`;
  const layerSub = e.fitType === 'offload'
    ? `${Math.round(e.gpuRatio * 100)}% on VRAM · ${e.totalLayers - e.gpuLayers}L on RAM`
    : e.fitType === 'wont_fit'
      ? `Short by ${e.deficitGB.toFixed(1)} GB`
      : hw.isCpuOnly
        ? 'All layers in System RAM'
        : '100% resident in fast memory';

  const ppText = e.prefillTokS > 0 ? `${formatInt(e.prefillTokS)} tok/s` : '—';
  const ttftSub = e.ttftMs > 0 ? `1K prompt TTFT: ${formatTtft(e.ttftMs)}` : 'Insufficient memory';

  const maxCtxText = e.maxContextInFastMem >= 1024
    ? `${formatContext(e.maxContextInFastMem)} tokens`
    : e.maxContextInFastMem > 0
      ? `${e.maxContextInFastMem} tokens`
      : 'Exceeds fast mem';

  const quantCardsHtml = quantEvals
    .map((qe) => {
      const isCurrent = qe.quant.id === state.config.quantId;
      const spd = formatSpeed(qe.decodeTokS, qe.fitType);
      return `
        <button type="button" class="quant-card ${isCurrent ? 'active' : ''}" data-quick-quant="${qe.quant.id}">
          <div class="quant-card-top">
            <span>${qe.quant.label}</span>
            <span class="status-pill ${qe.status}" style="padding: 1px 7px; font-size: 0.66rem;">${escapeHtml(qe.statusLabel)}</span>
          </div>
          <div class="quant-card-meta">${qe.totalMemGB.toFixed(1)} GB · ${spd !== '—' ? `${spd} tok/s` : 'No fit'}</div>
        </button>
      `;
    })
    .join('');

  return `
    <div class="inspector-drawer">
      <p class="inspector-note">${escapeHtml(e.model.note)}</p>

      <div class="inspector-grid">
        <div class="stat-box">
          <span class="stat-box-label">Layer Placement</span>
          <span class="stat-box-val">${layerLabel}</span>
          <span class="stat-box-sub">${layerSub}</span>
        </div>
        <div class="stat-box">
          <span class="stat-box-label">Prompt Prefill</span>
          <span class="stat-box-val">${ppText}</span>
          <span class="stat-box-sub">${ttftSub}</span>
        </div>
        <div class="stat-box">
          <span class="stat-box-label">Max Fast-Mem Context</span>
          <span class="stat-box-val">${maxCtxText}</span>
          <span class="stat-box-sub">Native limit: ${formatContext(e.model.maxNativeCtx)}</span>
        </div>
        <div class="stat-box">
          <span class="stat-box-label">Memory Breakdown</span>
          <span class="stat-box-val">${e.totalMemGB.toFixed(1)} GB</span>
          <span class="stat-box-sub">${e.weightsGB.toFixed(1)}W + ${e.kvCacheGB.toFixed(2)}KV + ${e.overheadGB.toFixed(1)}OH</span>
        </div>
      </div>

      <div class="quant-strip">
        <span class="section-micro-label">Quantization Trade-Offs (click to apply)</span>
        <div class="quant-cards">${quantCardsHtml}</div>
      </div>

      <div class="inspector-advice">${escapeHtml(e.advice)}</div>
    </div>
  `;
}

function renderAll() {
  const hw = resolveHardwareCapabilities(state.config);
  const allModels = getAllModels();
  const evaluations = allModels.map((m) => evaluateModel(m, state.config, { hw }));
  const summary = calculateHardwareSummary(state.config, evaluations, state.expandedModelId);

  renderSummary(summary);
  renderModelMatrix(evaluations, hw);
}

// ============================================================================
// State Mutations & Event Wiring
// ============================================================================

function applyQuickPreset(presetId) {
  const preset = QUICK_RIG_PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  state.activePresetId = preset.id;
  Object.assign(state.config, preset.config);
  syncConfiguratorUI();
  renderAll();
}

function switchPlatform(platformId) {
  if (!PLATFORMS[platformId]) return;
  state.config.platform = platformId;
  state.activePresetId = null;

  if (platformId === 'discrete') {
    const gpu = findHardwarePreset('discrete', state.config.gpuId);
    state.config.vramGB = gpu.vramGB;
    state.config.vramBandwidthGBs = gpu.bandwidthGBs;
    state.config.gpuTflops = gpu.fp16Tflops;
    if (state.config.backendId === 'mlx') state.config.backendId = 'llamacpp';
  } else if (platformId === 'apple') {
    const soc = findHardwarePreset('apple', state.config.socId);
    state.config.vramGB = soc.vramGB;
    state.config.vramBandwidthGBs = soc.bandwidthGBs;
    state.config.gpuTflops = soc.fp16Tflops;
    state.config.unifiedCap = soc.defaultCap;
    state.config.gpuCount = 1;
    state.config.backendId = 'mlx';
  } else if (platformId === 'apu') {
    const apu = findHardwarePreset('apu', state.config.apuId);
    state.config.vramGB = apu.vramGB;
    state.config.vramBandwidthGBs = apu.bandwidthGBs;
    state.config.gpuTflops = apu.fp16Tflops;
    state.config.unifiedCap = apu.defaultCap;
    state.config.gpuCount = 1;
    if (state.config.backendId === 'mlx') state.config.backendId = 'llamacpp';
  } else if (platformId === 'cpu') {
    state.config.gpuCount = 0;
    if (state.config.backendId === 'mlx' || state.config.backendId === 'exllamav2') {
      state.config.backendId = 'llamacpp';
    }
  }

  syncConfiguratorUI();
  renderAll();
}

function selectDiscreteGpu(gpuId) {
  state.activePresetId = null;
  state.config.gpuId = gpuId;
  const gpu = findHardwarePreset('discrete', gpuId);
  if (gpu) {
    state.config.vramGB = gpu.vramGB;
    state.config.vramBandwidthGBs = gpu.bandwidthGBs;
    state.config.gpuTflops = gpu.fp16Tflops;
    if (gpu.nvlink && state.config.gpuCount > 1) {
      state.config.interconnectId = 'nvlink';
    }
  }
  syncConfiguratorUI();
  renderAll();
}

function switchMode(newMode) {
  state.mode = newMode;
  syncConfiguratorUI();
  renderAll();
}

function bindEvents() {
  // Theme Switch
  el.themeLightBtn.addEventListener('click', () => applyTheme('light'));
  el.themeDarkBtn.addEventListener('click', () => applyTheme('dark'));

  // Share Rig
  el.shareRigBtn.addEventListener('click', async () => {
    const hash = serializeConfigToHash();
    try {
      window.history.replaceState(null, '', hash);
    } catch {
      // Ignore in opaque-origin preview sandboxes
    }
    const fullUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(fullUrl);
      showToast('Shareable rig URL copied to clipboard');
    } catch {
      showToast('URL updated in address bar — copy to share');
    }
  });

  // 3-Mode Input Switcher
  el.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  document.querySelectorAll('[data-switch-mode]').forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.switchMode));
  });

  // Quick Rig Presets
  el.presetChips.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset-id]');
    if (btn) applyQuickPreset(btn.dataset.presetId);
  });

  // Platform Grid
  el.platformGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-platform-id]');
    if (btn) switchPlatform(btn.dataset.platformId);
  });

  // GPU Catalog Switcher (Featured vs PassMark List)
  el.gpuCatalogSwitch.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-gpu-catalog]');
    if (!btn) return;
    state.gpuCatalog = btn.dataset.gpuCatalog;
    syncConfiguratorUI();
    if (state.gpuCatalog === 'passmark') {
      el.passmarkSearch.focus();
    }
  });

  // PassMark Search Input
  el.passmarkSearch.addEventListener('input', (e) => {
    state.passmarkSearch = e.target.value;
    renderPassmarkList();
  });

  // PassMark Vendor / Category Filter Chips
  el.passmarkFilters.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-pm-filter]');
    if (!chip) return;
    state.passmarkFilter = chip.dataset.pmFilter;
    el.passmarkFilters.querySelectorAll('.pm-chip').forEach((c) => c.classList.toggle('active', c === chip));
    renderPassmarkList();
  });

  // PassMark GPU List Selection
  el.passmarkList.addEventListener('click', (e) => {
    const item = e.target.closest('[data-pm-gpu-id]');
    if (!item) return;
    selectDiscreteGpu(item.dataset.pmGpuId);
  });

  // Hardware Preset Dropdown
  el.hardwarePresetSelect.addEventListener('change', (e) => {
    const val = e.target.value;
    state.activePresetId = null;
    const p = state.config.platform;
    if (p === 'discrete') {
      selectDiscreteGpu(val);
      return;
    } else if (p === 'apple') {
      state.config.socId = val;
      const soc = findHardwarePreset('apple', val);
      state.config.vramGB = soc.vramGB;
      state.config.vramBandwidthGBs = soc.bandwidthGBs;
      state.config.gpuTflops = soc.fp16Tflops;
      state.config.unifiedCap = soc.defaultCap;
    } else if (p === 'apu') {
      state.config.apuId = val;
      const apu = findHardwarePreset('apu', val);
      state.config.vramGB = apu.vramGB;
      state.config.vramBandwidthGBs = apu.bandwidthGBs;
      state.config.gpuTflops = apu.fp16Tflops;
      state.config.unifiedCap = apu.defaultCap;
    } else {
      state.config.cpuProfileId = val;
    }
    syncConfiguratorUI();
    renderAll();
  });

  // Simple Mode System RAM Dropdown
  el.simpleRamSelect.addEventListener('change', (e) => {
    state.activePresetId = null;
    state.config.systemRamGB = Number(e.target.value) || 64;
    syncConfiguratorUI();
    renderAll();
  });

  // VRAM Slider + Number Input
  el.vramSlider.addEventListener('input', (e) => {
    state.activePresetId = null;
    state.config.vramGB = Number(e.target.value);
    el.vramInput.value = String(state.config.vramGB);
    el.gpucountValue.textContent = `${state.config.gpuCount}× (${state.config.gpuCount * state.config.vramGB} GB)`;
    updateSliderFill(el.vramSlider);
    renderAll();
  });
  el.vramInput.addEventListener('input', (e) => {
    const val = Math.max(4, Math.min(512, Number(e.target.value) || 4));
    state.activePresetId = null;
    state.config.vramGB = val;
    el.vramSlider.value = String(Math.min(Number(el.vramSlider.max), val));
    updateSliderFill(el.vramSlider);
    renderAll();
  });

  // Bandwidth Slider + Number Input
  el.bandwidthSlider.addEventListener('input', (e) => {
    state.activePresetId = null;
    state.config.vramBandwidthGBs = Number(e.target.value);
    el.bandwidthInput.value = String(state.config.vramBandwidthGBs);
    updateSliderFill(el.bandwidthSlider);
    renderAll();
  });
  el.bandwidthInput.addEventListener('input', (e) => {
    const val = Math.max(40, Math.min(4000, Number(e.target.value) || 40));
    state.activePresetId = null;
    state.config.vramBandwidthGBs = val;
    el.bandwidthSlider.value = String(Math.min(3400, val));
    updateSliderFill(el.bandwidthSlider);
    renderAll();
  });

  // System RAM Slider
  el.sysramSlider.addEventListener('input', (e) => {
    state.activePresetId = null;
    state.config.systemRamGB = Number(e.target.value);
    el.sysramValue.textContent = `${state.config.systemRamGB} GB`;
    updateSliderFill(el.sysramSlider);
    renderAll();
  });

  // GPU Count Slider
  el.gpucountSlider.addEventListener('input', (e) => {
    state.activePresetId = null;
    state.config.gpuCount = Number(e.target.value);
    el.gpucountValue.textContent = `${state.config.gpuCount}× (${state.config.gpuCount * state.config.vramGB} GB)`;
    updateSliderFill(el.gpucountSlider);
    renderAll();
  });

  // Quantization Selector
  el.quantSelect.addEventListener('change', (e) => {
    state.config.quantId = e.target.value;
    const qObj = QUANTIZATIONS.find((q) => q.id === state.config.quantId);
    if (qObj) el.quantBpwLabel.textContent = qObj.shortDesc;
    renderAll();
  });

  // Context Length Slider
  el.contextSlider.addEventListener('input', (e) => {
    const idx = Number(e.target.value);
    state.config.contextLength = CONTEXT_STEPS[idx] || 8192;
    el.contextValue.textContent = `${formatContext(state.config.contextLength)} tokens`;
    updateSliderFill(el.contextSlider);
    renderAll();
  });

  // Power Mode Controls
  el.interconnectSelect.addEventListener('change', (e) => {
    state.activePresetId = null;
    state.config.interconnectId = e.target.value;
    renderAll();
  });

  el.ramtierSelect.addEventListener('change', (e) => {
    state.activePresetId = null;
    const rt = findRamTier(e.target.value);
    state.config.ramTierId = rt.id;
    state.config.ramBandwidthGBs = rt.bandwidthGBs;
    renderAll();
  });

  el.unifiedcapSlider.addEventListener('input', (e) => {
    state.activePresetId = null;
    const pct = Number(e.target.value);
    state.config.unifiedCap = pct / 100;
    el.unifiedcapValue.textContent = `${pct}% (${Math.round(state.config.vramGB * state.config.unifiedCap)} GB usable)`;
    updateSliderFill(el.unifiedcapSlider);
    renderAll();
  });

  el.tflopsSlider.addEventListener('input', (e) => {
    state.activePresetId = null;
    state.config.gpuTflops = Number(e.target.value);
    el.tflopsValue.textContent = `${Math.round(state.config.gpuTflops)} TFLOPS`;
    updateSliderFill(el.tflopsSlider);
    renderAll();
  });

  el.kvquantSelect.addEventListener('change', (e) => {
    state.config.kvQuantId = e.target.value;
    renderAll();
  });

  el.backendSelect.addEventListener('change', (e) => {
    state.config.backendId = e.target.value;
    renderAll();
  });

  el.flashAttnToggle.addEventListener('click', () => {
    state.config.flashAttention = !state.config.flashAttention;
    el.flashAttnToggle.setAttribute('aria-checked', String(state.config.flashAttention));
    renderAll();
  });

  // Model Matrix Filters, Search & Sort
  el.filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      state.filter = pill.dataset.filter;
      el.filterPills.forEach((p) => p.classList.toggle('active', p === pill));
      renderAll();
    });
  });

  el.modelSearch.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderAll();
  });

  el.modelSort.addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderAll();
  });

  // Custom Model Drawer Toggle & Submit
  el.toggleCustomModelBtn.addEventListener('click', () => {
    const isHidden = el.customModelDrawer.hidden;
    el.customModelDrawer.hidden = !isHidden;
    el.toggleCustomModelBtn.classList.toggle('active', isHidden);
    el.toggleCustomModelBtn.setAttribute('aria-expanded', String(isHidden));
    if (isHidden) el.customName.focus();
  });

  el.customTotalB.addEventListener('input', () => {
    if (el.customArch.value === 'dense') {
      el.customActiveB.value = el.customTotalB.value;
    }
  });

  el.customArch.addEventListener('change', () => {
    const total = Number(el.customTotalB.value) || 40;
    if (el.customArch.value === 'dense') {
      el.customActiveB.value = String(total);
    } else if (Number(el.customActiveB.value) >= total) {
      el.customActiveB.value = String(Math.max(1, Math.round(total * 0.15)));
    }
  });

  el.customModelDrawer.addEventListener('submit', (e) => {
    e.preventDefault();
    const totalB = Math.max(0.5, Math.min(2000, Number(el.customTotalB.value) || 14));
    const isMoE = el.customArch.value === 'moe';
    const activeB = isMoE
      ? Math.max(0.5, Math.min(totalB, Number(el.customActiveB.value) || Math.round(totalB * 0.2)))
      : totalB;
    const name = el.customName.value.trim() || `Custom ${totalB}B${isMoE ? ` (${activeB}B Act.)` : ''}`;

    // Estimate realistic transformer layer count & GQA heads from parameter scale
    const estLayers = Math.max(24, Math.min(128, Math.round(24 + Math.sqrt(totalB) * 6.5)));
    const id = `custom-${Date.now()}`;
    const customModel = {
      id,
      name,
      family: 'Custom',
      totalParamsB: totalB,
      activeParamsB: activeB,
      isMoE,
      layers: estLayers,
      kvHeads: 8,
      headDim: 128,
      kvType: 'gqa',
      maxNativeCtx: 131072,
      tags: [isMoE ? 'MoE' : 'Dense'],
      isCustom: true,
      note: `User-defined ${isMoE ? 'sparse MoE' : 'dense'} model (${totalB}B total / ${activeB}B active, estimated ${estLayers} layers, GQA-8).`,
    };

    state.customModels.unshift(customModel);
    state.expandedModelId = id;
    state.filter = 'all';
    el.filterPills.forEach((p) => p.classList.toggle('active', p.dataset.filter === 'all'));
    el.customName.value = '';
    el.customModelDrawer.hidden = true;
    el.toggleCustomModelBtn.classList.remove('active');
    el.toggleCustomModelBtn.setAttribute('aria-expanded', 'false');
    renderAll();
    showToast(`Added "${name}" to the Model Matrix`);
  });

  // Model Matrix Delegated Clicks (Expand Row + Quick Quant Cards)
  el.modelList.addEventListener('click', (e) => {
    const quantBtn = e.target.closest('[data-quick-quant]');
    if (quantBtn) {
      e.stopPropagation();
      const newQuant = quantBtn.dataset.quickQuant;
      state.config.quantId = newQuant;
      syncConfiguratorUI();
      renderAll();
      showToast(`Quantization switched to ${newQuant}`);
      return;
    }

    const rowBtn = e.target.closest('[data-toggle-model]');
    if (rowBtn) {
      const modelId = rowBtn.dataset.toggleModel;
      state.expandedModelId = state.expandedModelId === modelId ? null : modelId;
      renderAll();
    }
  });
}

// ============================================================================
// Bootstrap
// ============================================================================

function init() {
  initTheme();
  populateStaticOptions();
  hydrateFromHash();
  syncConfiguratorUI();
  bindEvents();
  renderAll();
}

init();
