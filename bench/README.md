# 性能复测 · Benchmark guide

[中文首页](../README.md) · [English home](../README.en.md) · [离线报告 / Offline report](../outputs/Horizon-Performance.html)

## 无需安装的复测 · In-browser check

下载并打开 `outputs/Horizon-Performance.html`，点击「开始复测」。浏览器独立线程会核对 999 组自旋、每组 1,024 个方向的阴影半径，然后交替运行两版代码各五轮。报告还可导出原始记录、拖动滑杆比较截图、查看放大八倍的逐通道差值。

Open the downloaded report and click **开始复测**. A worker checks all 1,022,976 quantized radii across 999 spin settings, then times each implementation five times in alternating order. Use the image slider or **差值 ×8** to inspect the largest structural difference among the 13 image pairs. The report includes separate downloads for recorded and local results.

## 实测范围 · Recorded results

Windows · Edge 159.0.4402.55 · Core i7-13700F · RTX 4080 SUPER · Node.js 24.24.0

| 测试 / Test | 上一版 / Previous | 优化版 / Optimized | 测量范围 / Scope |
| --- | ---: | ---: | --- |
| [阴影轮廓 / Shadow profile](shadow-times.json) | 2,162.81 μs | 11.64 μs | 1,024 directions per calculation |
| [GPU 绘制 / GPU draw](results-final-time.json) | 1.016 ms | 0.445 ms | 11 scenes, 1920 × 1080, high quality |
| [页面播放 / Playback](results-final-play.json) · [反序 / Reverse run](results-reverse-play.json) | 187.0 FPS | 239.0 FPS | Six segments including the HUD |
| 舰桥 / Bridge subset | 81.0 FPS | 237.3 FPS | Two of the six playback segments |
| [软件绘制 / Software rendering](results-softFinal-gpu.json) | 321.0 ms | 109.4 ms | 960 × 540, synchronized wall time |
| [镜头进入包围球 / Camera incursions](results-cameraFinal-camera.json) | 1,199 | 0 | 32,000 sampled camera positions |
| [全程 4K / Continuous 4K](endurance.json) | — | 219.6 FPS | 150 s at 3840 × 2160, nine bridges and four formations |

**口径**　185.7 倍是单次阴影计算的提速。GPU 查询仅计三维绘制，播放帧率还包括页面更新并受浏览器调度影响。软件[自动模式](results-softFinal-auto.json)允许两个版本使用不同的内部分辨率，不能用它推断等画质提速。结果取决于设备、驱动和刷新率。

**Scope**　The 185.7× figure applies to the shadow function alone. GPU timing covers 3D drawing. Playback includes page updates and browser scheduling. [Automatic software mode](results-softFinal-auto.json) changes internal resolution, so use the fixed-size test for like-for-like comparisons. Hardware, drivers and refresh rate affect results.

## 运行浏览器脚本 · Browser tests

从仓库根目录运行。以下可选浏览器测试使用已安装的 Edge、Node.js 24、Playwright 与 Sharp。只有像素对照需要 Sharp。若 Edge 不在默认位置，可将 `EDGE` 环境变量设为兼容的浏览器可执行文件路径。

Run from the repository root with Edge installed. The optional browser checks use Node.js 24 and Playwright. Only pixel comparisons require Sharp. Set the `EDGE` environment variable to a compatible browser executable to override the default Edge channel.

~~~sh
npm install --no-save --package-lock=false playwright@1.62.1 sharp@0.35.5
node bench/bench.cjs base,new,new,base time retest
node bench/bench.cjs base,new play retest
node bench/bench.cjs new,base play reverse
node bench/bench.cjs base,new camera cameraTest
node bench/screens.cjs
node bench/compare.cjs
node bench/endurance.cjs
~~~

- **`time`**　预热后，每个场景测 5 组，每组 24 帧。取组均值的中位数，再对轮次和场景等权平均。使用 `EXT_disjoint_timer_query_webgl2`。无有效 GPU 计时器时可改用 `gpu` 测同步墙钟时间。

  After warm-up, take the median of five 24-frame batch averages per scene, then weight runs and scenes equally. The timer requires the WebGL extension above. Use `gpu` for synchronized wall time if that extension is unavailable.
- **`play`**　每段先等待 22 次动画回调，再统计至少 2.4 秒的绘制帧数。两轮交换先后顺序。

  Each segment waits 22 animation callbacks, then counts rendered frames for at least 2.4 seconds. The second run reverses version order.
- **`camera`**　保留机位与编队计算，跳过 GPU 提交。统计的是相机位置进入舰体包围球的次数。舰体间距另用 `node src/verify-spacing.cjs` 检验。

  This mode runs camera and formation calculations without GPU draws. It counts camera positions inside hull bounds. The separate spacing test checks ship-to-ship clearance.
- **`screens.cjs` + `compare.cjs`**　两版各截 13 张 1600 × 900 的高精度画面。SSIM 对完整的 8 × 8 亮度区块求平均。原始[对照数据](differences-base-final.json)和[独立复测](differences-recheck.json)的最低值都是 0.995738。

  The scripts capture 13 high-quality frames per version. SSIM averages full, non-overlapping 8 × 8 luminance blocks. Both the recorded and independent runs produced a minimum of 0.995738.
- **`endurance.cjs`**　优化版按原速播放完整航程，每 10 秒切换机位。默认 4K，可用 `W` 和 `H` 指定尺寸。

  Plays the optimized build for 150 seconds, changing views every 10 seconds. The default is 4K. Set `W` and `H` to change the viewport.

浏览器复测结果写入 `work/`。本目录保留 [上一版网页](baseline.html)和随发行版冻结的测量结果。重建报告用 `python bench/report.py`，它会验证两版 HTML 的 SHA-256。修改渲染器后需重新采集数据，旧数据只适用于原测量版本。

Browser retests write to `work/`. This directory retains the baseline and frozen measurements. Run `python bench/report.py` to rebuild the original report. The script checks both HTML hashes to prevent applying old measurements to a modified renderer.
