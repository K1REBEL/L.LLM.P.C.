# L.LLM.P.C. — Local LLM Performance Calculator

A zero-dependency, single-page web application that calculates how well any computer hardware configuration runs local open-weight LLMs (Dense & Mixture-of-Experts, 3B to 671B).

## Features

- **Dual Precision Themes**: Switch seamlessly between **Lab Light** (warm technical alabaster & signal vermilion) and **Silicon Dark** (matte anodized charcoal & phosphor amber).
- **Featured + PassMark GPU & CPU Catalogs**:
  - **Discrete GPUs**: Curated 25-card **Featured** dropdown (in Simple/Hybrid) plus the searchable **PassMark List (242 GPUs)** from [videocardbenchmark.net](https://www.videocardbenchmark.net/gpu_list.php), filterable by vendor (`NVIDIA`, `AMD`, `Intel`) and class (`Laptop`, `Workstation`, `Datacenter`) with G3D & Compute scores.
  - **CPU Only**: Curated 38-CPU **Featured** dropdown (in Simple/Hybrid) plus the searchable **PassMark List (257 CPUs)** from [cpubenchmark.net](https://www.cpubenchmark.net/), filterable by vendor (`AMD`, `Intel`, `ARM`) and class (`Desktop`, `Laptop`, `Workstation`, `Server`) with PassMark CPU Mark readouts and automatic RAM channel bandwidth selection.
- **Apple Silicon Multi-Dimensional Configurator**: Configure **Device Type** (`MacBook Pro`, `MacBook Air`, `MacBook Neo`, `Mac Studio`, `Mac mini`, `iMac`, `Mac Pro`), **Apple Silicon Chip** (55 official M1–M6 & A18 Pro configs), **Unified Memory** (with dynamic memory bandwidth where applicable), and **Storage (SSD)** per [Apple Support Specs](https://support.apple.com/en-eg/116943), including SSD storage headroom checks.
- **Expanded Unified APU & AI Mini Catalog**: 32 grouped options across AMD Ryzen AI Max (Strix Halo), AMD Ryzen AI & Mini PCs, NVIDIA DGX Spark & Jetson, Intel Core Ultra (Lunar/Arrow/Meteor/Panther Lake), Qualcomm Snapdragon X / X2, and handheld APUs.
- **Synced 3-Mode Hardware Configurator**:
  - **Simple**: Quick rig presets, platform picker, GPU/Apple/APU/CPU selector, and System RAM.
  - **Hybrid**: Quick rig presets plus custom overrides for VRAM / Unified Memory, bandwidth, multi-GPU count, weight quantization (`IQ2_XXS` to `FP16`), and context window (`2K`–`128K`).
  - **Power**: Streamlined direct hardware workspace (Quick Rig Presets and Featured tabs omitted to go straight to full PassMark catalogs) with GPU interconnect (`PCIe 3/4/5`, `NVLink`), System RAM channel speed, Unified Memory allocation cap, FP16 Tensor TFLOPS, KV cache precision (`FP16 / Q8_0 / Q4_0`), inference runtime (`llama.cpp`, `MLX`, `vLLM`, `ExLlamaV2`), and Flash Attention toggle.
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
