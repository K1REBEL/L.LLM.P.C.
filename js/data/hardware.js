/**
 * Hardware Database & Rig Presets for L.LLM.P.C.
 * Specifications sourced from official vendor datasheets (VRAM, memory bandwidth, FP16 Tensor TFLOPS).
 */

export const PLATFORMS = {
  discrete: {
    id: 'discrete',
    label: 'Discrete GPU + CPU',
    shortLabel: 'Discrete GPU',
    isUnified: false,
  },
  apple: {
    id: 'apple',
    label: 'Apple Silicon Unified',
    shortLabel: 'Apple Silicon',
    isUnified: true,
  },
  apu: {
    id: 'apu',
    label: 'Unified APU / AI Mini',
    shortLabel: 'Unified APU',
    isUnified: true,
  },
  cpu: {
    id: 'cpu',
    label: 'CPU Only (System RAM)',
    shortLabel: 'CPU Only',
    isUnified: false,
  },
};

import { PASSMARK_GPUS } from './passmark_gpus.js';

export const ALL_DISCRETE_GPUS = [...PASSMARK_GPUS].sort((a, b) => (b.g3dMark || 0) - (a.g3dMark || 0));

export const DISCRETE_GPUS = PASSMARK_GPUS.filter((g) => g.featured);

export { PASSMARK_GPUS };

export const APPLE_SOCS = [
  // M4 Family
  { id: 'm4_base_16', name: 'Apple M4 (16 GB)', vramGB: 16, bandwidthGBs: 120, fp16Tflops: 8.6, defaultCap: 0.72 },
  { id: 'm4_base_24', name: 'Apple M4 (24 GB)', vramGB: 24, bandwidthGBs: 120, fp16Tflops: 8.6, defaultCap: 0.75 },
  { id: 'm4_pro_24', name: 'Apple M4 Pro (24 GB)', vramGB: 24, bandwidthGBs: 273, fp16Tflops: 17.2, defaultCap: 0.75 },
  { id: 'm4_pro_48', name: 'Apple M4 Pro (48 GB)', vramGB: 48, bandwidthGBs: 273, fp16Tflops: 17.2, defaultCap: 0.75 },
  { id: 'm4_pro_64', name: 'Apple M4 Pro (64 GB)', vramGB: 64, bandwidthGBs: 273, fp16Tflops: 17.2, defaultCap: 0.78 },
  { id: 'm4_max_64', name: 'Apple M4 Max (64 GB)', vramGB: 64, bandwidthGBs: 546, fp16Tflops: 36.8, defaultCap: 0.78 },
  { id: 'm4_max_128', name: 'Apple M4 Max (128 GB)', vramGB: 128, bandwidthGBs: 546, fp16Tflops: 36.8, defaultCap: 0.80 },

  // M3 Family
  { id: 'm3_max_64', name: 'Apple M3 Max (64 GB)', vramGB: 64, bandwidthGBs: 400, fp16Tflops: 28.4, defaultCap: 0.78 },
  { id: 'm3_max_128', name: 'Apple M3 Max (128 GB)', vramGB: 128, bandwidthGBs: 400, fp16Tflops: 28.4, defaultCap: 0.80 },
  { id: 'm3_ultra_256', name: 'Apple M3 Ultra (256 GB)', vramGB: 256, bandwidthGBs: 819, fp16Tflops: 56.8, defaultCap: 0.82 },
  { id: 'm3_ultra_512', name: 'Apple M3 Ultra (512 GB)', vramGB: 512, bandwidthGBs: 819, fp16Tflops: 56.8, defaultCap: 0.85 },

  // M2 & M1 Classics
  { id: 'm2_max_64', name: 'Apple M2 Max (64 GB)', vramGB: 64, bandwidthGBs: 400, fp16Tflops: 27.0, defaultCap: 0.78 },
  { id: 'm2_max_96', name: 'Apple M2 Max (96 GB)', vramGB: 96, bandwidthGBs: 400, fp16Tflops: 27.0, defaultCap: 0.80 },
  { id: 'm2_ultra_192', name: 'Apple M2 Ultra (192 GB)', vramGB: 192, bandwidthGBs: 800, fp16Tflops: 54.0, defaultCap: 0.82 },
  { id: 'm1_max_64', name: 'Apple M1 Max (64 GB)', vramGB: 64, bandwidthGBs: 400, fp16Tflops: 20.8, defaultCap: 0.75 },
  { id: 'm1_pro_16', name: 'Apple M1 Pro (16 GB)', vramGB: 16, bandwidthGBs: 200, fp16Tflops: 10.4, defaultCap: 0.72 },
];

export const UNIFIED_APUS = [
  { id: 'strix_halo_64', name: 'AMD Ryzen AI Max+ 395 (64 GB)', vramGB: 64, bandwidthGBs: 256, fp16Tflops: 59, defaultCap: 0.78 },
  { id: 'strix_halo_128', name: 'AMD Ryzen AI Max+ 395 (128 GB)', vramGB: 128, bandwidthGBs: 256, fp16Tflops: 59, defaultCap: 0.80 },
  { id: 'dgx_spark_128', name: 'NVIDIA DGX Spark / GB10 (128 GB)', vramGB: 128, bandwidthGBs: 273, fp16Tflops: 125, defaultCap: 0.85 },
  { id: 'jetson_orin_64', name: 'NVIDIA Jetson AGX Orin (64 GB)', vramGB: 64, bandwidthGBs: 204, fp16Tflops: 68, defaultCap: 0.82 },
];

export const CPU_PROFILES = [
  { id: 'cpu_consumer_ddr5', name: 'Desktop CPU (Ryzen 9 / Core Ultra, AVX2/512)', fp16Tflops: 3.4 },
  { id: 'cpu_consumer_ddr4', name: 'Mainstream Desktop / Laptop CPU', fp16Tflops: 1.8 },
  { id: 'cpu_workstation', name: 'Workstation CPU (Threadripper / Xeon W)', fp16Tflops: 7.5 },
  { id: 'cpu_server_epyc', name: 'Server CPU (Dual EPYC / Xeon AVX-512 AMX)', fp16Tflops: 16.0 },
];

export const RAM_TIERS = [
  { id: 'ddr4_dual', label: 'DDR4 Dual-Channel (~38 GB/s)', bandwidthGBs: 38 },
  { id: 'ddr5_dual', label: 'DDR5 Dual-Channel (~76 GB/s)', bandwidthGBs: 76 },
  { id: 'ddr5_fast', label: 'DDR5-6400+ Dual-Ch (~95 GB/s)', bandwidthGBs: 95 },
  { id: 'ddr5_quad', label: 'DDR5 Quad-Channel (~185 GB/s)', bandwidthGBs: 185 },
  { id: 'ddr5_octa', label: 'DDR5 8-Channel Server (~330 GB/s)', bandwidthGBs: 330 },
  { id: 'ddr5_12ch', label: 'DDR5 12-Channel EPYC (~460 GB/s)', bandwidthGBs: 460 },
];

export const INTERCONNECTS = [
  { id: 'pcie3', label: 'PCIe 3.0 x16 (12 GB/s)', bandwidthGBs: 12, multiGpuEfficiency: 0.78 },
  { id: 'pcie4', label: 'PCIe 4.0 x16 (25 GB/s)', bandwidthGBs: 25, multiGpuEfficiency: 0.85 },
  { id: 'pcie5', label: 'PCIe 5.0 x16 (50 GB/s)', bandwidthGBs: 50, multiGpuEfficiency: 0.90 },
  { id: 'nvlink', label: 'NVLink / SXM (300+ GB/s)', bandwidthGBs: 300, multiGpuEfficiency: 0.95 },
];

export const BACKENDS = [
  { id: 'llamacpp', label: 'llama.cpp / Ollama / LM Studio', shortLabel: 'llama.cpp', bwEfficiency: 0.78, prefillEfficiency: 0.58, overheadFactor: 1.0 },
  { id: 'mlx', label: 'Apple MLX', shortLabel: 'MLX', bwEfficiency: 0.84, prefillEfficiency: 0.65, overheadFactor: 0.92 },
  { id: 'vllm', label: 'vLLM (Tensor Parallel)', shortLabel: 'vLLM', bwEfficiency: 0.82, prefillEfficiency: 0.76, overheadFactor: 1.15 },
  { id: 'exllamav2', label: 'ExLlamaV2 / TabbyAPI', shortLabel: 'ExLlamaV2', bwEfficiency: 0.86, prefillEfficiency: 0.72, overheadFactor: 0.95 },
];

export const QUICK_RIG_PRESETS = [
  {
    id: 'rtx4090_ws',
    label: 'RTX 4090 PC',
    sublabel: '24 GB VRAM · 64 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'rtx4090',
      gpuCount: 1,
      vramGB: 24,
      vramBandwidthGBs: 1008,
      gpuTflops: 165,
      systemRamGB: 64,
      ramTierId: 'ddr5_dual',
      ramBandwidthGBs: 76,
      interconnectId: 'pcie4',
      backendId: 'llamacpp',
    },
  },
  {
    id: 'rtx5090_flagship',
    label: 'RTX 5090 Flagship',
    sublabel: '32 GB VRAM · 64 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'rtx5090',
      gpuCount: 1,
      vramGB: 32,
      vramBandwidthGBs: 1792,
      gpuTflops: 209,
      systemRamGB: 64,
      ramTierId: 'ddr5_fast',
      ramBandwidthGBs: 95,
      interconnectId: 'pcie5',
      backendId: 'llamacpp',
    },
  },
  {
    id: 'm4_max_128',
    label: 'MacBook M4 Max',
    sublabel: '128 GB Unified · 546 GB/s',
    config: {
      platform: 'apple',
      socId: 'm4_max_128',
      gpuCount: 1,
      vramGB: 128,
      vramBandwidthGBs: 546,
      gpuTflops: 36.8,
      unifiedCap: 0.80,
      backendId: 'mlx',
    },
  },
  {
    id: 'dual_3090',
    label: 'Dual RTX 3090 Lab',
    sublabel: '48 GB VRAM · NVLink',
    config: {
      platform: 'discrete',
      gpuId: 'rtx3090',
      gpuCount: 2,
      vramGB: 24,
      vramBandwidthGBs: 936,
      gpuTflops: 71,
      systemRamGB: 128,
      ramTierId: 'ddr4_dual',
      ramBandwidthGBs: 38,
      interconnectId: 'nvlink',
      backendId: 'vllm',
    },
  },
  {
    id: 'm3_ultra_512',
    label: 'Mac Studio M3 Ultra',
    sublabel: '512 GB Unified · 819 GB/s',
    config: {
      platform: 'apple',
      socId: 'm3_ultra_512',
      gpuCount: 1,
      vramGB: 512,
      vramBandwidthGBs: 819,
      gpuTflops: 56.8,
      unifiedCap: 0.85,
      backendId: 'mlx',
    },
  },
  {
    id: 'strix_halo_128',
    label: 'Strix Halo 128 GB',
    sublabel: '128 GB Unified · 256 GB/s',
    config: {
      platform: 'apu',
      apuId: 'strix_halo_128',
      gpuCount: 1,
      vramGB: 128,
      vramBandwidthGBs: 256,
      gpuTflops: 59,
      unifiedCap: 0.80,
      backendId: 'llamacpp',
    },
  },
  {
    id: 'gaming_laptop_8gb',
    label: '8 GB Laptop',
    sublabel: 'RTX 4060 · 32 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'rtx4060',
      gpuCount: 1,
      vramGB: 8,
      vramBandwidthGBs: 272,
      gpuTflops: 30,
      systemRamGB: 32,
      ramTierId: 'ddr5_dual',
      ramBandwidthGBs: 76,
      interconnectId: 'pcie4',
      backendId: 'llamacpp',
    },
  },
];
