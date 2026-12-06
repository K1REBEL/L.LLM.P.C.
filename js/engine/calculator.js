/**
 * Physics-Based Local LLM Inference Calculator for L.LLM.P.C.
 * Computes memory footprint (weights, KV cache, overhead), layer offload split,
 * memory-bandwidth-bound generation speed (tok/s), compute-bound prompt processing (PP tok/s),
 * time-to-first-token (TTFT), max VRAM context window, and bottleneck diagnostics.
 */

import {
  ALL_CPUS,
  ALL_DISCRETE_GPUS,
  BACKENDS,
  DISCRETE_GPUS,
  FEATURED_CPUS,
  INTERCONNECTS,
  PLATFORMS,
  RAM_TIERS,
  UNIFIED_APUS,
  findAppleChip,
  formatStorageCapacity,
} from '../data/hardware.js';
import { KV_CACHE_QUANTS, QUANTIZATIONS } from '../data/models.js';

const OS_VRAM_RESERVE_GB = 0.7; // Display server / desktop compositor reserve on discrete GPUs
const OS_RAM_RESERVE_GB = 4.0;  // OS & background apps reserve on System RAM

export function getQuantSpec(quantId) {
  return QUANTIZATIONS.find((q) => q.id === quantId) || QUANTIZATIONS[2]; // default Q4_K_M
}

export function getKvQuantSpec(kvQuantId) {
  return KV_CACHE_QUANTS.find((q) => q.id === kvQuantId) || KV_CACHE_QUANTS[0]; // default fp16
}

export function getBackendSpec(backendId) {
  return BACKENDS.find((b) => b.id === backendId) || BACKENDS[0];
}

export function getInterconnectSpec(interconnectId) {
  return INTERCONNECTS.find((i) => i.id === interconnectId) || INTERCONNECTS[1];
}

/**
 * Derive effective hardware pool capacities, bandwidths, and compute from config state.
 */
export function resolveHardwareCapabilities(config) {
  const platform = PLATFORMS[config.platform] || PLATFORMS.discrete;
  const backend = getBackendSpec(config.backendId);
  const interconnect = getInterconnectSpec(config.interconnectId);
  const gpuCount = platform.id === 'discrete' ? Math.max(1, Number(config.gpuCount) || 1) : 1;

  // Multi-GPU scaling penalty (pipeline/tensor parallelism overhead)
  const multiGpuFactor = gpuCount === 1
    ? 1.0
    : Math.pow(interconnect.multiGpuEfficiency, Math.log2(gpuCount));

  if (platform.isUnified) {
    const totalUnifiedGB = Math.max(8, Number(config.vramGB) || 64);
    const cap = Math.min(0.92, Math.max(0.55, Number(config.unifiedCap) || 0.78));
    const usableFastMemGB = Math.max(4, totalUnifiedGB * cap);
    const peakBwGBs = Math.max(40, Number(config.vramBandwidthGBs) || 273);
    const effectiveFastBwGBs = peakBwGBs * backend.bwEfficiency;
    const gpuTflops = Math.max(4, Number(config.gpuTflops) || 20);

    return {
      platform,
      isUnified: true,
      isCpuOnly: false,
      gpuCount: 1,
      rawFastMemGB: totalUnifiedGB,
      usableFastMemGB,
      rawSystemRamGB: totalUnifiedGB,
      usableSystemRamGB: 0, // Unified pool already counted in fast memory
      totalUsablePoolGB: usableFastMemGB,
      peakFastBwGBs: peakBwGBs,
      effectiveFastBwGBs,
      effectiveRamBwGBs: effectiveFastBwGBs,
      effectiveComputeTflops: gpuTflops * backend.prefillEfficiency,
      cpuTflops: 2.5,
      interconnectBwGBs: peakBwGBs,
      backend,
      interconnect,
      multiGpuFactor: 1.0,
    };
  }

  // System RAM metrics (used for CPU-only and discrete GPU partial offload)
  const rawSystemRamGB = Math.max(8, Number(config.systemRamGB) || 32);
  const usableSystemRamGB = Math.max(4, rawSystemRamGB - Math.min(OS_RAM_RESERVE_GB, rawSystemRamGB * 0.25));
  const ramBwGBs = Math.max(16, Number(config.ramBandwidthGBs) || 76);
  const effectiveRamBwGBs = ramBwGBs * 0.72; // Realistic DDR sustained read utilization for LLM inference
  const cpuProfile = ALL_CPUS.find((c) => c.id === config.cpuProfileId)
    || ALL_CPUS.find((c) => c.id === 'r9_9950x')
    || FEATURED_CPUS[0];

  if (platform.id === 'cpu') {
    return {
      platform,
      isUnified: false,
      isCpuOnly: true,
      gpuCount: 0,
      rawFastMemGB: 0,
      usableFastMemGB: 0,
      rawSystemRamGB,
      usableSystemRamGB,
      totalUsablePoolGB: usableSystemRamGB,
      peakFastBwGBs: ramBwGBs,
      effectiveFastBwGBs: effectiveRamBwGBs,
      effectiveRamBwGBs,
      effectiveComputeTflops: cpuProfile.fp16Tflops * 0.65,
      cpuTflops: cpuProfile.fp16Tflops,
      cpuProfile,
      interconnectBwGBs: ramBwGBs,
      backend,
      interconnect,
      multiGpuFactor: 1.0,
    };
  }

  // Discrete GPU(s) + System RAM
  const singleVramGB = Math.max(4, Number(config.vramGB) || 24);
  const rawFastMemGB = singleVramGB * gpuCount;
  // Reserve display overhead on primary GPU + small CUDA context overhead per extra GPU
  const reserveGB = OS_VRAM_RESERVE_GB + (gpuCount - 1) * 0.35;
  const usableFastMemGB = Math.max(2, rawFastMemGB - reserveGB);

  const singleBwGBs = Math.max(80, Number(config.vramBandwidthGBs) || 1008);
  // Under tensor/pipeline parallel decode, aggregate bandwidth scales with multi-GPU efficiency
  // Pipeline parallel (default llama.cpp) executes one GPU at a time -> closer to 1x BW,
  // Tensor parallel (vLLM / NVLink / ExLlamaV2 TP) aggregates bandwidth across GPUs.
  const isTensorParallel = backend.id === 'vllm' || backend.id === 'exllamav2' || interconnect.id === 'nvlink';
  const bwScaling = gpuCount === 1
    ? 1.0
    : isTensorParallel
      ? gpuCount * multiGpuFactor * 0.85
      : 1.0 + (gpuCount - 1) * 0.12; // Small overlap benefit for pipeline parallel

  const peakFastBwGBs = singleBwGBs * (isTensorParallel ? gpuCount : 1);
  const effectiveFastBwGBs = singleBwGBs * bwScaling * backend.bwEfficiency;

  const singleTflops = Math.max(8, Number(config.gpuTflops) || 100);
  const effectiveComputeTflops = singleTflops * gpuCount * multiGpuFactor * backend.prefillEfficiency;

  return {
    platform,
    isUnified: false,
    isCpuOnly: false,
    gpuCount,
    rawFastMemGB,
    usableFastMemGB,
    rawSystemRamGB,
    usableSystemRamGB,
    totalUsablePoolGB: usableFastMemGB + usableSystemRamGB,
    peakFastBwGBs,
    effectiveFastBwGBs,
    effectiveRamBwGBs,
    effectiveComputeTflops,
    cpuTflops: cpuProfile.fp16Tflops,
    interconnectBwGBs: interconnect.bandwidthGBs,
    backend,
    interconnect,
    multiGpuFactor,
  };
}

/**
 * Compute KV cache footprint (GB) for a given model, context length, and KV quant.
 */
export function calculateKvCacheGB(model, contextLength, kvQuantId, flashAttention = true) {
  const kvSpec = getKvQuantSpec(kvQuantId);
  const ctx = Math.max(512, Number(contextLength) || 8192);
  let bytes;

  if (model.kvType === 'mla') {
    // DeepSeek Multi-Head Latent Attention stores compressed latent vector per layer
    bytes = model.layers * model.headDim * ctx * kvSpec.bytesPerElement;
  } else {
    // Standard GQA / MHA: 2 (K + V) * layers * kvHeads * headDim * context * bytesPerElement
    bytes = 2 * model.layers * model.kvHeads * model.headDim * ctx * kvSpec.bytesPerElement;
    if (model.kvEfficiencyFactor) {
      // Sliding-window attention (e.g., Gemma 3 interleaved local/global layers)
      const localCap = Math.min(ctx, 1024);
      const effectiveCtx = localCap + (ctx - localCap) * model.kvEfficiencyFactor;
      bytes = 2 * model.layers * model.kvHeads * model.headDim * effectiveCtx * kvSpec.bytesPerElement;
    }
  }

  // Slight reduction in temporary attention scratch when Flash Attention is active
  const faFactor = flashAttention ? 1.0 : 1.12;
  return (bytes / 1e9) * faFactor;
}

/**
 * Compute runtime & activation scratch buffer overhead (GB).
 */
export function calculateOverheadGB(model, contextLength, backend, flashAttention = true) {
  const base = 0.45 + Math.min(2.2, model.totalParamsB * 0.0085);
  const ctxScratch = flashAttention
    ? Math.min(1.4, (contextLength / 32768) * 0.35)
    : Math.min(3.5, (contextLength / 16384) * 0.85);
  return (base + ctxScratch) * backend.overheadFactor;
}

/**
 * Evaluate a single model against the current hardware configuration.
 */
export function evaluateModel(model, config, options = {}) {
  const hw = options.hw || resolveHardwareCapabilities(config);
  const quant = getQuantSpec(options.quantId || config.quantId);
  const contextLength = Math.min(
    model.maxNativeCtx || 131072,
    Math.max(1024, Number(options.contextLength || config.contextLength) || 8192)
  );
  const kvQuantId = config.kvQuantId || 'fp16';
  const flashAttention = config.flashAttention !== false;

  const weightsGB = (model.totalParamsB * quant.bpw) / 8;
  const activeWeightsGB = (model.activeParamsB * quant.bpw) / 8;
  const kvCacheGB = calculateKvCacheGB(model, contextLength, kvQuantId, flashAttention);
  const overheadGB = calculateOverheadGB(model, contextLength, hw.backend, flashAttention);
  const totalMemGB = weightsGB + kvCacheGB + overheadGB;

  // Determine fit mode & exact GPU layer offload split
  let fitType = 'wont_fit';
  let gpuLayers = 0;
  let gpuRatio = 0;
  const totalLayers = model.layers;
  let deficitGB = 0;

  if (hw.isCpuOnly) {
    if (totalMemGB <= hw.usableSystemRamGB) {
      fitType = 'cpu';
      gpuLayers = 0;
      gpuRatio = 0;
    } else {
      fitType = 'wont_fit';
      deficitGB = totalMemGB - hw.usableSystemRamGB;
    }
  } else if (totalMemGB <= hw.usableFastMemGB) {
    fitType = hw.isUnified ? 'unified' : 'vram';
    gpuLayers = totalLayers;
    gpuRatio = 1.0;
  } else if (!hw.isUnified && totalMemGB <= hw.totalUsablePoolGB) {
    fitType = 'offload';
    // Keep KV cache + overhead on GPU if space permits, allocate remaining VRAM to model layers
    const spaceForWeights = Math.max(0, hw.usableFastMemGB - overheadGB - Math.min(kvCacheGB, hw.usableFastMemGB * 0.25));
    const rawRatio = Math.min(0.98, Math.max(0, spaceForWeights / weightsGB));
    gpuLayers = Math.floor(totalLayers * rawRatio);
    gpuRatio = gpuLayers / totalLayers;
  } else {
    fitType = 'wont_fit';
    deficitGB = totalMemGB - hw.totalUsablePoolGB;
  }

  // MoE routing / sparse expert memory locality overhead
  const moeMultiplier = model.isMoE ? 1.24 : 1.0;
  // Average active KV cache read per generated token (~55% of configured context window)
  const kvReadPerTokenGB = kvCacheGB * 0.55;
  const activeReadPerTokenGB = activeWeightsGB * moeMultiplier + kvReadPerTokenGB;

  // Decode speed (tok/s) & Prefill speed (PP tok/s)
  let decodeTokS = 0;
  let prefillTokS = 0;
  let ttftMs = 0;

  if (fitType === 'vram' || fitType === 'unified') {
    // Bandwidth-bound decode with small kernel launch latency floor (~1.8 ms/tok)
    const bwTimeSec = activeReadPerTokenGB / hw.effectiveFastBwGBs;
    const latencyFloorSec = 0.0018 + (model.layers * 0.000025);
    decodeTokS = 1 / (bwTimeSec + latencyFloorSec);

    // Compute-bound prefill (2 * activeParams FLOPs per token)
    const flopsPerToken = 2 * model.activeParamsB * 1e9;
    // Slight dequantization penalty at ultra-low bitwidths
    const quantComputeFactor = quant.bpw < 4 ? 0.85 : quant.bpw <= 8.5 ? 0.94 : 1.0;
    const rawPrefill = (hw.effectiveComputeTflops * 1e12 * quantComputeFactor) / flopsPerToken;
    // Cap prefill by memory bandwidth ceiling for very small models
    prefillTokS = Math.min(rawPrefill, decodeTokS * 45);
  } else if (fitType === 'offload') {
    const cpuRatio = 1 - gpuRatio;
    const gpuWeightReadGB = activeWeightsGB * moeMultiplier * gpuRatio + kvReadPerTokenGB * Math.min(1, gpuRatio + 0.25);
    const ramWeightReadGB = activeWeightsGB * moeMultiplier * cpuRatio + kvReadPerTokenGB * Math.max(0, 1 - (gpuRatio + 0.25));

    const gpuTimeSec = gpuWeightReadGB / hw.effectiveFastBwGBs;
    const ramTimeSec = ramWeightReadGB / hw.effectiveRamBwGBs;
    // PCIe activation handoff overhead between GPU and CPU layers
    const pcieOverheadSec = (0.04 / hw.interconnectBwGBs) * 2 + 0.008;
    decodeTokS = 1 / (gpuTimeSec + ramTimeSec + pcieOverheadSec);

    const flopsPerToken = 2 * model.activeParamsB * 1e9;
    const gpuPrefillTime = (flopsPerToken * gpuRatio) / (hw.effectiveComputeTflops * 1e12);
    const cpuPrefillTime = (flopsPerToken * cpuRatio) / (hw.cpuTflops * 0.6 * 1e12);
    prefillTokS = 1 / (gpuPrefillTime + cpuPrefillTime + 0.0005);
  } else if (fitType === 'cpu') {
    const ramTimeSec = activeReadPerTokenGB / hw.effectiveRamBwGBs;
    decodeTokS = 1 / (ramTimeSec + 0.004);

    const flopsPerToken = 2 * model.activeParamsB * 1e9;
    prefillTokS = (hw.effectiveComputeTflops * 1e12) / flopsPerToken;
  }

  if (prefillTokS > 0) {
    // Representative 1,024-token prompt Time-To-First-Token in milliseconds
    ttftMs = (1024 / prefillTokS) * 1000 + (decodeTokS > 0 ? 1000 / decodeTokS : 0);
  }

  // Classify Playability Tier
  let status = 'wont_fit';
  let statusLabel = "Won't Fit";
  let statusRank = 5;

  if (fitType === 'wont_fit') {
    status = 'wont_fit';
    statusLabel = "Won't Fit";
    statusRank = 5;
  } else if (fitType === 'offload') {
    if (decodeTokS >= 18) {
      status = 'usable';
      statusLabel = 'Fast Offload';
      statusRank = 3;
    } else if (decodeTokS >= 2.5) {
      status = 'offload';
      statusLabel = 'Partial Offload';
      statusRank = 4;
    } else {
      status = 'crawl';
      statusLabel = 'Crawl (Offload)';
      statusRank = 4.5;
    }
  } else if (decodeTokS >= 50) {
    status = 'blazing';
    statusLabel = 'Blazing';
    statusRank = 1;
  } else if (decodeTokS >= 20) {
    status = 'smooth';
    statusLabel = 'Smooth';
    statusRank = 2;
  } else if (decodeTokS >= 8) {
    status = 'usable';
    statusLabel = 'Usable';
    statusRank = 3;
  } else if (decodeTokS >= 2.5) {
    status = 'offload';
    statusLabel = hw.isCpuOnly ? 'CPU Slow' : 'Slow';
    statusRank = 4;
  } else {
    status = 'crawl';
    statusLabel = 'Crawl';
    statusRank = 4.5;
  }

  // Analytic Max Context Window that fits strictly in fast memory (VRAM / Unified)
  let maxContextInFastMem = 0;
  if (!hw.isCpuOnly) {
    const baseOverhead = calculateOverheadGB(model, 4096, hw.backend, flashAttention);
    const availableForKv = hw.usableFastMemGB - weightsGB - baseOverhead;
    if (availableForKv > 0) {
      const kvAt8K = calculateKvCacheGB(model, 8192, kvQuantId, flashAttention);
      const kvPerToken = kvAt8K / 8192;
      if (kvPerToken > 0) {
        const rawMax = Math.floor(availableForKv / kvPerToken);
        maxContextInFastMem = Math.min(model.maxNativeCtx || 131072, Math.max(0, rawMax));
      }
    }
  } else {
    const baseOverhead = calculateOverheadGB(model, 4096, hw.backend, flashAttention);
    const availableForKv = hw.usableSystemRamGB - weightsGB - baseOverhead;
    if (availableForKv > 0) {
      const kvAt8K = calculateKvCacheGB(model, 8192, kvQuantId, flashAttention);
      const kvPerToken = kvAt8K / 8192;
      maxContextInFastMem = Math.min(model.maxNativeCtx || 131072, Math.max(0, Math.floor(availableForKv / kvPerToken)));
    }
  }

  // Memory utilization ratio relative to fast memory pool (or System RAM if CPU-only)
  const primaryPoolGB = hw.isCpuOnly ? hw.usableSystemRamGB : hw.usableFastMemGB;
  const memFillPct = primaryPoolGB > 0 ? (totalMemGB / primaryPoolGB) * 100 : 999;

  // Helpful, concise bottleneck & recommendation note
  let advice = '';
  if (fitType === 'wont_fit') {
    advice = `Exceeds total memory by ${deficitGB.toFixed(1)} GB. Try a lower quantization (IQ3_M / IQ2_XXS) or higher memory capacity.`;
  } else if (fitType === 'offload') {
    const shortfall = Math.max(0.5, totalMemGB - hw.usableFastMemGB);
    advice = `Needs ${shortfall.toFixed(1)} GB more VRAM to avoid RAM offload. Dropping quant or context window may fit 100% on GPU.`;
  } else if (fitType === 'cpu') {
    advice = `Running entirely on System RAM (${Math.round(hw.effectiveRamBwGBs)} GB/s effective). Adding a discrete GPU will boost speed 5–15×.`;
  } else if (decodeTokS >= 50) {
    advice = `Optimal full-speed fit with ${(hw.usableFastMemGB - totalMemGB).toFixed(1)} GB headroom. You can comfortably raise context or try Q6_K / Q8_0.`;
  } else if (decodeTokS >= 20) {
    advice = `Great interactive speed (${decodeTokS.toFixed(1)} tok/s — faster than reading pace) with ${(hw.usableFastMemGB - totalMemGB).toFixed(1)} GB free.`;
  } else {
    advice = `Fits in fast memory, but limited by memory bandwidth (${Math.round(hw.peakFastBwGBs)} GB/s). Consider an MoE model for faster replies.`;
  }

  if (config.platform === 'apple' && config.appleStorageGB) {
    const usableDiskGB = config.appleStorageGB * 0.78;
    if (weightsGB > usableDiskGB) {
      advice += ` Storage note: ${weightsGB.toFixed(1)} GB weights exceed comfortable free space on ${formatStorageCapacity(config.appleStorageGB)}.`;
    }
  }

  return {
    model,
    quant,
    contextLength,
    weightsGB,
    kvCacheGB,
    overheadGB,
    totalMemGB,
    fitType,
    gpuLayers,
    totalLayers,
    gpuRatio,
    deficitGB,
    decodeTokS,
    prefillTokS,
    ttftMs,
    status,
    statusLabel,
    statusRank,
    maxContextInFastMem,
    memFillPct,
    advice,
  };
}

/**
 * Evaluate a model across 4 key quantizations for the expanded telemetry inspector.
 */
export function evaluateQuantComparison(model, config, hw) {
  const targets = ['IQ3_M', 'Q4_K_M', 'Q6_K', 'Q8_0'];
  return targets.map((qId) => evaluateModel(model, config, { quantId: qId, hw }));
}

/**
 * Summarize overall hardware tier, primary bottleneck, max comfortable model size,
 * and benchmark memory allocation bar for the top summary panel.
 */
export function calculateHardwareSummary(config, evaluations, selectedModelId) {
  const hw = resolveHardwareCapabilities(config);

  // Determine Hardware Tier classification
  let tierName = 'Entry Tier';
  let tierSubtitle = '';

  if (hw.isCpuOnly) {
    tierName = hw.rawSystemRamGB >= 128 ? 'CPU Server Tier' : 'CPU-Only Tier';
    tierSubtitle = `${hw.rawSystemRamGB} GB System RAM`;
  } else if (hw.rawFastMemGB >= 192) {
    tierName = 'Frontier AI Lab';
    tierSubtitle = hw.isUnified ? `${hw.rawFastMemGB} GB Unified` : `${hw.rawFastMemGB} GB VRAM (${hw.gpuCount}× GPU)`;
  } else if (hw.rawFastMemGB >= 64) {
    tierName = 'Pro AI Workstation';
    tierSubtitle = hw.isUnified ? `${hw.rawFastMemGB} GB Unified` : `${hw.rawFastMemGB} GB VRAM (${hw.gpuCount}× GPU)`;
  } else if (hw.rawFastMemGB >= 24) {
    tierName = 'Workstation Tier';
    tierSubtitle = hw.isUnified ? `${hw.rawFastMemGB} GB Unified` : `${hw.rawFastMemGB} GB VRAM${hw.gpuCount > 1 ? ` (${hw.gpuCount}×)` : ''}`;
  } else if (hw.rawFastMemGB >= 12) {
    tierName = 'Enthusiast Tier';
    tierSubtitle = `${hw.rawFastMemGB} GB ${hw.isUnified ? 'Unified' : 'VRAM'}`;
  } else {
    tierName = 'Compact / Entry Tier';
    tierSubtitle = `${hw.rawFastMemGB} GB ${hw.isUnified ? 'Unified' : 'VRAM'}`;
  }

  // Estimate max comfortable dense Q4_K_M model (~8K context, fits in fast memory)
  const poolForMax = hw.isCpuOnly ? hw.usableSystemRamGB : hw.usableFastMemGB;
  const maxDenseParamsB = Math.max(1, Math.floor((poolForMax * 0.88 * 8) / 4.85));
  let maxModelLabel = `~${maxDenseParamsB}B Q4`;
  if (maxDenseParamsB >= 400) maxModelLabel = '671B MoE / 400B+';
  else if (maxDenseParamsB >= 200) maxModelLabel = '235B MoE / 200B';
  else if (maxDenseParamsB >= 115) maxModelLabel = '123B Dense';
  else if (maxDenseParamsB >= 65) maxModelLabel = '70B Dense';
  else if (maxDenseParamsB >= 30) maxModelLabel = '32B Dense';
  else if (maxDenseParamsB >= 22) maxModelLabel = '24B–27B Dense';
  else if (maxDenseParamsB >= 13) maxModelLabel = '14B Dense';
  else if (maxDenseParamsB >= 8) maxModelLabel = '8B–12B Dense';
  else maxModelLabel = '3B–4B Dense';

  // Primary Bottleneck Diagnosis
  let bottleneck = 'Balanced';
  let bottleneckDetail = '';
  if (hw.isCpuOnly) {
    bottleneck = 'No Discrete GPU';
    bottleneckDetail = 'Limited by System RAM bandwidth & CPU prefill compute';
  } else if (hw.usableFastMemGB <= 16) {
    bottleneck = 'VRAM Capacity';
    bottleneckDetail = 'Fits 8B–14B cleanly; larger models spill to RAM';
  } else if (hw.peakFastBwGBs < 320 && hw.usableFastMemGB >= 48) {
    bottleneck = 'Memory Bandwidth';
    bottleneckDetail = 'Large capacity fits big models, but decode speed favors MoE';
  } else if (hw.usableFastMemGB <= 32 && hw.peakFastBwGBs >= 800) {
    bottleneck = 'VRAM Capacity';
    bottleneckDetail = 'High bandwidth makes 14B–32B fly; 70B+ requires offload';
  } else if (hw.effectiveComputeTflops < 35 && hw.usableFastMemGB >= 64) {
    bottleneck = 'Prefill Compute';
    bottleneckDetail = 'Great decode speed & capacity; long prompts take longer TTFT';
  } else {
    bottleneck = 'Well Balanced';
    bottleneckDetail = 'Strong capacity, bandwidth, and Tensor compute across tiers';
  }

  // Pick the active reference model for the top Memory Allocation Bar
  let focusEval = evaluations.find((e) => e.model.id === selectedModelId);
  if (!focusEval) {
    // Pick the largest model that comfortably fits in fast memory, or the smallest model overall
    const fitting = evaluations.filter((e) => e.fitType === 'vram' || e.fitType === 'unified' || e.fitType === 'cpu');
    if (fitting.length > 0) {
      focusEval = fitting.reduce((best, cur) => (cur.model.totalParamsB > best.model.totalParamsB ? cur : best), fitting[0]);
    } else {
      focusEval = evaluations[0];
    }
  }

  const fitsCount = evaluations.filter((e) => e.fitType === 'vram' || e.fitType === 'unified').length;
  const smoothOrBetterCount = evaluations.filter((e) => e.status === 'blazing' || e.status === 'smooth').length;

  return {
    hw,
    tierName,
    tierSubtitle,
    maxModelLabel,
    bottleneck,
    bottleneckDetail,
    focusEval,
    fitsCount,
    smoothOrBetterCount,
    totalCount: evaluations.length,
  };
}

/**
 * Helper to look up preset hardware details by ID.
 */
export function findHardwarePreset(platform, id, subId) {
  if (platform === 'discrete') {
    return ALL_DISCRETE_GPUS.find((g) => g.id === id) || ALL_DISCRETE_GPUS.find((g) => g.id === 'rtx4090') || DISCRETE_GPUS[0];
  }
  if (platform === 'apple') {
    return findAppleChip(id, subId);
  }
  if (platform === 'apu') {
    return UNIFIED_APUS.find((a) => a.id === id) || UNIFIED_APUS.find((a) => a.id === 'strix_halo_128') || UNIFIED_APUS[0];
  }
  if (platform === 'cpu') {
    return ALL_CPUS.find((c) => c.id === id) || ALL_CPUS.find((c) => c.id === 'r9_9950x') || FEATURED_CPUS[0];
  }
  return null;
}

export function findRamTier(ramTierId) {
  return RAM_TIERS.find((r) => r.id === ramTierId) || RAM_TIERS[1];
}
