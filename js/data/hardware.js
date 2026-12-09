/**
 * Hardware Database & Rig Presets for L.LLM.P.C.
 * Specifications sourced from official vendor datasheets, PassMark GPU/CPU charts,
 * and Apple Support Tech Specs (VRAM, memory bandwidth, FP16 Tensor TFLOPS, SSD storage).
 */

import { PASSMARK_GPUS } from './passmark_gpus.js';
import { PASSMARK_CPUS } from './passmark_cpus.js';
import {
  APPLE_DEVICES,
  APPLE_SUPPORT_URL,
  findAppleDevice,
  findAppleChip,
  getAppleChipBandwidth,
  formatStorageCapacity,
} from './apple_silicon.js';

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

// Discrete GPUs (PassMark catalog)
export const ALL_DISCRETE_GPUS = [...PASSMARK_GPUS].sort((a, b) => (b.g3dMark || 0) - (a.g3dMark || 0));
export const DISCRETE_GPUS = PASSMARK_GPUS.filter((g) => g.featured);
export { PASSMARK_GPUS };

// CPUs (PassMark catalog)
export const ALL_CPUS = [...PASSMARK_CPUS].sort((a, b) => (b.cpuMark || 0) - (a.cpuMark || 0));
export const FEATURED_CPUS = PASSMARK_CPUS.filter((c) => c.featured);
export const CPU_PROFILES = ALL_CPUS;
export { PASSMARK_CPUS };

// Apple Silicon (Multi-dimension Device -> Chip -> Memory -> Storage)
export {
  APPLE_DEVICES,
  APPLE_SUPPORT_URL,
  findAppleDevice,
  findAppleChip,
  getAppleChipBandwidth,
  formatStorageCapacity,
};

// Expanded Unified APU / AI Mini / Edge / Handheld Catalog
export const UNIFIED_APUS = [
  // AMD Ryzen AI Max (Strix Halo / Gorgon Halo — 256-bit LPDDR5X)
  { id: 'strix_halo_495_128', name: 'AMD Ryzen AI Max+ 495 (128 GB)', vendorGroup: 'AMD Ryzen AI Max (Halo)', vendor: 'AMD', vramGB: 128, bandwidthGBs: 273, fp16Tflops: 66, defaultCap: 0.80, archNote: 'Radeon 8065S · 256-bit LPDDR5X-8533' },
  { id: 'strix_halo_495_64', name: 'AMD Ryzen AI Max+ 495 (64 GB)', vendorGroup: 'AMD Ryzen AI Max (Halo)', vendor: 'AMD', vramGB: 64, bandwidthGBs: 273, fp16Tflops: 66, defaultCap: 0.78, archNote: 'Radeon 8065S · 256-bit LPDDR5X-8533' },
  { id: 'strix_halo_128', name: 'AMD Ryzen AI Max+ 395 (128 GB)', vendorGroup: 'AMD Ryzen AI Max (Halo)', vendor: 'AMD', vramGB: 128, bandwidthGBs: 256, fp16Tflops: 59, defaultCap: 0.80, archNote: 'Radeon 8060S (40 CU) · 256-bit LPDDR5X-8000' },
  { id: 'strix_halo_64', name: 'AMD Ryzen AI Max+ 395 (64 GB)', vendorGroup: 'AMD Ryzen AI Max (Halo)', vendor: 'AMD', vramGB: 64, bandwidthGBs: 256, fp16Tflops: 59, defaultCap: 0.78, archNote: 'Radeon 8060S (40 CU) · 256-bit LPDDR5X-8000' },
  { id: 'strix_halo_392_64', name: 'AMD Ryzen AI Max+ 392 (64 GB)', vendorGroup: 'AMD Ryzen AI Max (Halo)', vendor: 'AMD', vramGB: 64, bandwidthGBs: 256, fp16Tflops: 59, defaultCap: 0.78, archNote: 'Radeon 8060S (40 CU) · 256-bit LPDDR5X-8000' },
  { id: 'strix_halo_390_64', name: 'AMD Ryzen AI Max 390 (64 GB)', vendorGroup: 'AMD Ryzen AI Max (Halo)', vendor: 'AMD', vramGB: 64, bandwidthGBs: 256, fp16Tflops: 47, defaultCap: 0.78, archNote: 'Radeon 8050S (32 CU) · 256-bit LPDDR5X-8000' },
  { id: 'strix_halo_385_64', name: 'AMD Ryzen AI Max 385 (64 GB)', vendorGroup: 'AMD Ryzen AI Max (Halo)', vendor: 'AMD', vramGB: 64, bandwidthGBs: 256, fp16Tflops: 47, defaultCap: 0.78, archNote: 'Radeon 8050S (32 CU) · 256-bit LPDDR5X-8000' },
  { id: 'strix_halo_385_32', name: 'AMD Ryzen AI Max 385 (32 GB)', vendorGroup: 'AMD Ryzen AI Max (Halo)', vendor: 'AMD', vramGB: 32, bandwidthGBs: 256, fp16Tflops: 47, defaultCap: 0.75, archNote: 'Radeon 8050S (32 CU) · 256-bit LPDDR5X-8000' },

  // AMD Ryzen AI 9 / Strix Point / Hawk Point Laptops & Mini PCs
  { id: 'amd_hx475_64', name: 'AMD Ryzen AI 9 HX 475 (64 GB)', vendorGroup: 'AMD Ryzen AI & Mini PCs', vendor: 'AMD', vramGB: 64, bandwidthGBs: 136, fp16Tflops: 26, defaultCap: 0.76, archNote: 'Radeon 890M+ (16 CU) · LPDDR5X-8533' },
  { id: 'amd_hx470_32', name: 'AMD Ryzen AI 9 HX 470 (32 GB)', vendorGroup: 'AMD Ryzen AI & Mini PCs', vendor: 'AMD', vramGB: 32, bandwidthGBs: 128, fp16Tflops: 24, defaultCap: 0.75, archNote: 'Radeon 890M (16 CU) · LPDDR5X-8000' },
  { id: 'amd_hx375_64', name: 'AMD Ryzen AI 9 HX 375 (64 GB)', vendorGroup: 'AMD Ryzen AI & Mini PCs', vendor: 'AMD', vramGB: 64, bandwidthGBs: 128, fp16Tflops: 23, defaultCap: 0.76, archNote: 'Radeon 890M (16 CU) · LPDDR5X-8000' },
  { id: 'amd_hx370_32', name: 'AMD Ryzen AI 9 HX 370 (32 GB)', vendorGroup: 'AMD Ryzen AI & Mini PCs', vendor: 'AMD', vramGB: 32, bandwidthGBs: 120, fp16Tflops: 23, defaultCap: 0.75, archNote: 'Radeon 890M (16 CU) · LPDDR5X-7500' },
  { id: 'amd_ai9_365_32', name: 'AMD Ryzen AI 9 365 (32 GB)', vendorGroup: 'AMD Ryzen AI & Mini PCs', vendor: 'AMD', vramGB: 32, bandwidthGBs: 120, fp16Tflops: 18, defaultCap: 0.75, archNote: 'Radeon 880M (12 CU) · LPDDR5X-7500' },
  { id: 'amd_8845hs_64', name: 'AMD Ryzen 7 8845HS / 7840HS Mini PC (64 GB)', vendorGroup: 'AMD Ryzen AI & Mini PCs', vendor: 'AMD', vramGB: 64, bandwidthGBs: 90, fp16Tflops: 16.6, defaultCap: 0.75, archNote: 'Radeon 780M (12 CU) · Dual-Ch DDR5-5600' },
  { id: 'amd_8845hs_32', name: 'AMD Ryzen 7 8845HS / 7840HS Mini PC (32 GB)', vendorGroup: 'AMD Ryzen AI & Mini PCs', vendor: 'AMD', vramGB: 32, bandwidthGBs: 90, fp16Tflops: 16.6, defaultCap: 0.74, archNote: 'Radeon 780M (12 CU) · Dual-Ch DDR5-5600' },

  // NVIDIA AI Desktop Mini & Jetson Edge Modules
  { id: 'dgx_spark_128', name: 'NVIDIA DGX Spark / GB10 (128 GB)', vendorGroup: 'NVIDIA AI Mini & Jetson', vendor: 'NVIDIA', vramGB: 128, bandwidthGBs: 273, fp16Tflops: 125, defaultCap: 0.85, archNote: 'Blackwell GB10 · 256-bit LPDDR5X-8533' },
  { id: 'rtx_spark_n1x_128', name: 'NVIDIA RTX Spark N1X (128 GB)', vendorGroup: 'NVIDIA AI Mini & Jetson', vendor: 'NVIDIA', vramGB: 128, bandwidthGBs: 273, fp16Tflops: 118, defaultCap: 0.84, archNote: 'Blackwell N1X (6144 CUDA) · 256-bit LPDDR5X' },
  { id: 'jetson_thor_128', name: 'NVIDIA Jetson AGX Thor (128 GB)', vendorGroup: 'NVIDIA AI Mini & Jetson', vendor: 'NVIDIA', vramGB: 128, bandwidthGBs: 273, fp16Tflops: 200, defaultCap: 0.85, archNote: 'Blackwell Robotics SoC · 256-bit LPDDR5X' },
  { id: 'jetson_orin_64', name: 'NVIDIA Jetson AGX Orin (64 GB)', vendorGroup: 'NVIDIA AI Mini & Jetson', vendor: 'NVIDIA', vramGB: 64, bandwidthGBs: 204, fp16Tflops: 68, defaultCap: 0.82, archNote: 'Ampere 2048 CUDA · 256-bit LPDDR5' },
  { id: 'jetson_orin_32', name: 'NVIDIA Jetson AGX Orin (32 GB)', vendorGroup: 'NVIDIA AI Mini & Jetson', vendor: 'NVIDIA', vramGB: 32, bandwidthGBs: 204, fp16Tflops: 50, defaultCap: 0.80, archNote: 'Ampere 1792 CUDA · 256-bit LPDDR5' },
  { id: 'jetson_orin_nx_16', name: 'NVIDIA Jetson Orin NX (16 GB)', vendorGroup: 'NVIDIA AI Mini & Jetson', vendor: 'NVIDIA', vramGB: 16, bandwidthGBs: 102, fp16Tflops: 25, defaultCap: 0.78, archNote: 'Ampere 1024 CUDA · 128-bit LPDDR5' },
  { id: 'jetson_orin_nano_8', name: 'NVIDIA Jetson Orin Nano Super (8 GB)', vendorGroup: 'NVIDIA AI Mini & Jetson', vendor: 'NVIDIA', vramGB: 8, bandwidthGBs: 102, fp16Tflops: 16, defaultCap: 0.75, archNote: 'Ampere 1024 CUDA · 128-bit LPDDR5' },

  // Intel Core Ultra (Panther Lake / Lunar Lake / Arrow Lake)
  { id: 'intel_ux9_388h_64', name: 'Intel Core Ultra X9 388H (64 GB)', vendorGroup: 'Intel Core Ultra (Arc iGPU)', vendor: 'Intel', vramGB: 64, bandwidthGBs: 154, fp16Tflops: 36, defaultCap: 0.76, archNote: 'Arc Xe3 (12 Xe-Cores) · LPDDR5X-9600' },
  { id: 'intel_u9_288v_32', name: 'Intel Core Ultra 9 288V Lunar Lake (32 GB)', vendorGroup: 'Intel Core Ultra (Arc iGPU)', vendor: 'Intel', vramGB: 32, bandwidthGBs: 136, fp16Tflops: 33, defaultCap: 0.76, archNote: 'Arc 140V (8 Xe2) · On-Package LPDDR5X-8533' },
  { id: 'intel_u7_258v_32', name: 'Intel Core Ultra 7 258V Lunar Lake (32 GB)', vendorGroup: 'Intel Core Ultra (Arc iGPU)', vendor: 'Intel', vramGB: 32, bandwidthGBs: 136, fp16Tflops: 31, defaultCap: 0.76, archNote: 'Arc 140V (8 Xe2) · On-Package LPDDR5X-8533' },
  { id: 'intel_u9_285h_64', name: 'Intel Core Ultra 9 285H (64 GB)', vendorGroup: 'Intel Core Ultra (Arc iGPU)', vendor: 'Intel', vramGB: 64, bandwidthGBs: 134, fp16Tflops: 28, defaultCap: 0.75, archNote: 'Arc 140T (8 Xe+) · LPDDR5X-8400' },

  // Qualcomm Snapdragon X Series
  { id: 'qcom_x2_extreme_64', name: 'Qualcomm Snapdragon X2 Elite Extreme (64 GB)', vendorGroup: 'Qualcomm Snapdragon X', vendor: 'Qualcomm', vramGB: 64, bandwidthGBs: 228, fp16Tflops: 32, defaultCap: 0.76, archNote: 'Adreno X2 + 80 TOPS NPU · 192-bit LPDDR5X' },
  { id: 'qcom_x2_elite_32', name: 'Qualcomm Snapdragon X2 Elite (32 GB)', vendorGroup: 'Qualcomm Snapdragon X', vendor: 'Qualcomm', vramGB: 32, bandwidthGBs: 152, fp16Tflops: 22, defaultCap: 0.75, archNote: 'Adreno X2 · 128-bit LPDDR5X-9523' },
  { id: 'qcom_x_elite_32', name: 'Qualcomm Snapdragon X Elite (32 GB)', vendorGroup: 'Qualcomm Snapdragon X', vendor: 'Qualcomm', vramGB: 32, bandwidthGBs: 135, fp16Tflops: 12, defaultCap: 0.74, archNote: 'Adreno X1 + 45 TOPS NPU · LPDDR5X-8448' },

  // Gaming Handhelds & Compact APUs
  { id: 'amd_z2_extreme_32', name: 'AMD Ryzen Z2 Extreme Handheld (32 GB)', vendorGroup: 'Handheld & Compact APUs', vendor: 'AMD', vramGB: 32, bandwidthGBs: 128, fp16Tflops: 23, defaultCap: 0.74, archNote: 'Radeon 890M (16 CU) · LPDDR5X-8000' },
  { id: 'amd_z1_extreme_24', name: 'AMD Ryzen Z1 Extreme / ROG Ally X (24 GB)', vendorGroup: 'Handheld & Compact APUs', vendor: 'AMD', vramGB: 24, bandwidthGBs: 120, fp16Tflops: 16.6, defaultCap: 0.72, archNote: 'Radeon 780M (12 CU) · LPDDR5X-7500' },
  { id: 'steam_deck_oled_16', name: 'Valve Steam Deck OLED (16 GB)', vendorGroup: 'Handheld & Compact APUs', vendor: 'AMD', vramGB: 16, bandwidthGBs: 102, fp16Tflops: 5.2, defaultCap: 0.70, archNote: 'Sephiroth RDNA2 (8 CU) · LPDDR5-6400' },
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
  {
    id: 'rtx3060_12gb',
    label: 'RTX 3060 12 GB',
    sublabel: '12 GB VRAM · 32 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'rtx3060_12',
      gpuCount: 1,
      vramGB: 12,
      vramBandwidthGBs: 360,
      gpuTflops: 26,
      systemRamGB: 32,
      ramTierId: 'ddr4_dual',
      ramBandwidthGBs: 38,
      interconnectId: 'pcie4',
      backendId: 'llamacpp',
    },
  },
  {
    id: 'arc_b580_pc',
    label: 'Intel Arc B580',
    sublabel: '12 GB VRAM · 32 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'arc_b580',
      gpuCount: 1,
      vramGB: 12,
      vramBandwidthGBs: 456,
      gpuTflops: 54,
      systemRamGB: 32,
      ramTierId: 'ddr5_dual',
      ramBandwidthGBs: 76,
      interconnectId: 'pcie4',
      backendId: 'llamacpp',
    },
  },
  {
    id: 'rtx4070tis_pc',
    label: 'RTX 4070 Ti SUPER',
    sublabel: '16 GB VRAM · 32 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'rtx4070tis',
      gpuCount: 1,
      vramGB: 16,
      vramBandwidthGBs: 672,
      gpuTflops: 88,
      systemRamGB: 32,
      ramTierId: 'ddr5_dual',
      ramBandwidthGBs: 76,
      interconnectId: 'pcie4',
      backendId: 'llamacpp',
    },
  },
  {
    id: 'rtx5080_pc',
    label: 'RTX 5080 PC',
    sublabel: '16 GB VRAM · 64 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'rtx5080',
      gpuCount: 1,
      vramGB: 16,
      vramBandwidthGBs: 960,
      gpuTflops: 112,
      systemRamGB: 64,
      ramTierId: 'ddr5_fast',
      ramBandwidthGBs: 95,
      interconnectId: 'pcie5',
      backendId: 'llamacpp',
    },
  },
  {
    id: 'rx7900xtx_pc',
    label: 'RX 7900 XTX PC',
    sublabel: '24 GB VRAM · 64 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'rx7900xtx',
      gpuCount: 1,
      vramGB: 24,
      vramBandwidthGBs: 960,
      gpuTflops: 123,
      systemRamGB: 64,
      ramTierId: 'ddr5_dual',
      ramBandwidthGBs: 76,
      interconnectId: 'pcie4',
      backendId: 'llamacpp',
    },
  },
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
    id: 'rtx_pro_6000_ws',
    label: 'RTX PRO 6000 96 GB',
    sublabel: '96 GB VRAM · 128 GB RAM',
    config: {
      platform: 'discrete',
      gpuId: 'rtx_pro_6000_bw',
      gpuCount: 1,
      vramGB: 96,
      vramBandwidthGBs: 1792,
      gpuTflops: 250,
      systemRamGB: 128,
      ramTierId: 'ddr5_quad',
      ramBandwidthGBs: 185,
      interconnectId: 'pcie5',
      backendId: 'vllm',
    },
  },
  {
    id: 'mba_m4_24',
    label: 'MacBook Air M4',
    sublabel: '24 GB Unified · 120 GB/s',
    config: {
      platform: 'apple',
      appleDeviceId: 'macbook_air',
      appleChipId: 'mba_m4',
      appleStorageGB: 512,
      gpuCount: 1,
      vramGB: 24,
      vramBandwidthGBs: 120,
      gpuTflops: 8.6,
      unifiedCap: 0.72,
      backendId: 'mlx',
    },
  },
  {
    id: 'mini_m5_pro_64',
    label: 'Mac mini M5 Pro',
    sublabel: '64 GB Unified · 307 GB/s',
    config: {
      platform: 'apple',
      appleDeviceId: 'mac_mini',
      appleChipId: 'mini_m5_pro_20',
      appleStorageGB: 1000,
      gpuCount: 1,
      vramGB: 64,
      vramBandwidthGBs: 307,
      gpuTflops: 24.0,
      unifiedCap: 0.78,
      backendId: 'mlx',
    },
  },
  {
    id: 'mbp_m5_pro_48',
    label: 'MacBook Pro M5 Pro',
    sublabel: '48 GB Unified · 307 GB/s',
    config: {
      platform: 'apple',
      appleDeviceId: 'macbook_pro',
      appleChipId: 'mbp_m5_pro_20',
      appleStorageGB: 1000,
      gpuCount: 1,
      vramGB: 48,
      vramBandwidthGBs: 307,
      gpuTflops: 24.0,
      unifiedCap: 0.78,
      backendId: 'mlx',
    },
  },
  {
    id: 'm5_max_128',
    label: 'MacBook Pro M5 Max',
    sublabel: '128 GB Unified · 614 GB/s',
    config: {
      platform: 'apple',
      appleDeviceId: 'macbook_pro',
      appleChipId: 'mbp_m5_max_40',
      appleStorageGB: 2000,
      gpuCount: 1,
      vramGB: 128,
      vramBandwidthGBs: 614,
      gpuTflops: 48.0,
      unifiedCap: 0.80,
      backendId: 'mlx',
    },
  },
  {
    id: 'm5_ultra_512',
    label: 'Mac Studio M5 Ultra',
    sublabel: '512 GB Unified · 1.2 TB/s',
    config: {
      platform: 'apple',
      appleDeviceId: 'mac_studio',
      appleChipId: 'studio_m5_ultra_80',
      appleStorageGB: 4000,
      gpuCount: 1,
      vramGB: 512,
      vramBandwidthGBs: 1228,
      gpuTflops: 96.0,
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
];
