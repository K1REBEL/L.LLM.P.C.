# L.LLM.P.C. — Local LLM Performance Calculator

A zero-dependency, single-page web application that calculates how well any computer hardware configuration runs local open-weight LLMs (Dense & Mixture-of-Experts, 3B to 671B).

## Features

- **Dual Precision Themes**: Switch seamlessly between **Lab Light** (warm technical alabaster & signal vermilion) and **Silicon Dark** (matte anodized charcoal & phosphor amber).
- **Featured + PassMark GPU Catalog**: Keep the curated 25-card **Featured** AI GPU dropdown or switch to the searchable **PassMark List (242 GPUs)** sourced from [videocardbenchmark.net](https://www.videocardbenchmark.net/gpu_list.php) — filterable by vendor (`NVIDIA`, `AMD`, `Intel`) and class (`Laptop`, `Workstation`, `Datacenter`) with PassMark G3D Mark & DirectCompute readouts.
- **Synced 3-Mode Hardware Configurator**:
  - **Simple**: Quick rig presets, platform picker, GPU/SoC selector, and System RAM.
  - **Hybrid**: Custom overrides for VRAM / Unified Memory, bandwidth, multi-GPU count, weight quantization (`IQ2_XXS` to `FP16`), and context window (`2K`–`128K`).
  - **Power**: GPU interconnect (`PCIe 3/4/5`, `NVLink`), System RAM channel speed, Unified Memory allocation cap, FP16 Tensor TFLOPS, KV cache precision (`FP16 / Q8_0 / Q4_0`), inference runtime (`llama.cpp`, `MLX`, `vLLM`, `ExLlamaV2`), and Flash Attention toggle.
- **Physics-Based Inference Engine**:
  - Calculates weight memory, GQA / sliding-window / MLA KV cache footprint, and runtime overhead.
  - Solves exact GPU vs. System RAM layer offload splits.
  - Estimates memory-bandwidth-bound decode speed (`tok/s`, using active parameters for MoE models), compute-bound prompt processing (`PP tok/s`), Time-to-First-Token (`TTFT`), and maximum fast-memory context length.
- **Interactive Model Matrix & Custom Model Tester**: Filter by fit, Dense, MoE, Coding, or Reasoning; click any model row to inspect full telemetry and compare quantizations; or test your own custom model sizes.
- **Shareable Builds**: URL-hash serialization lets you bookmark or share any hardware build with one click.

## Running Locally

Because the app uses native ES modules (`<script type="module">`), serve the directory over HTTP:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.
