# Horizon Expedition · 视界远征

**[▶ Launch simulation](https://lishuiqiao.github.io/interstellar/)** · [Live benchmark report](https://lishuiqiao.github.io/interstellar/Horizon-Performance.html)　|　[简体中文](README.md) · **English**

[Download ZIP](https://github.com/lishuiqiao/interstellar/archive/refs/heads/main.zip) · [Meet the fleet](docs/images/fleet.jpg) · [Benchmark guide](bench/README.md)

Horizon Expedition is a **GPT 6.3 Astra test project**. Follow nine ships on a 150-second flight toward a rotating black hole, across the event horizon and out of a fictional white hole. You can board any ship, take control of the flagship, change the black hole's parameters and watch the orbit, gravity and tidal readings respond.

**The central question is whether GPT can combine mathematical reasoning, spatial modeling and game design in an interactive simulation whose results can be checked.** When a player changes formation near the black hole, the program must move nine ships safely and keep the bridge radar consistent with the external view. See [six capabilities and how to check them](#what-this-project-tests-in-gpt).

## Your first flight

1. **[Open the simulation](https://lishuiqiao.github.io/interstellar/)** in a browser. No account or installation is required. The flight starts automatically with sound muted. On a phone, use landscape mode. For offline use, [download the ZIP](https://github.com/lishuiqiao/interstellar/archive/refs/heads/main.zip), extract it and open `outputs/Horizon.html`.
2. Click a hull to board that ship, or press `2` to enter the flagship's bridge. Click the speaker in the upper right to turn on audio.
3. Press `J` to jump to **01:05** with the current camera. The fleet reaches the outer horizon about 13 seconds later. At **01:38**, press `1` to watch the fleet emerge from outside.

![Flight controls with numbered callouts for camera, ship selection, piloting, timeline, console and sound settings](docs/images/flight-guide.jpg)

## Flight controls

The interface is in Simplified Chinese. The numbers on this browser screenshot match the table below and appear only in the guide. [View the unmarked scene](docs/images/horizon.jpg)

| On screen | Mouse or touch | Keyboard |
| --- | --- | --- |
| ① Camera | Pick a view at the top. Drag to look around. Scroll or pinch to zoom. In free view, double-click empty space to resume automatic orbit. | `1` fleet, `2` bridge, `3` free orbit |
| ② Ship selection | Click a hull to board it. The marker points to Kaiyang (开阳). You can also select a ship from the name menu or the 3D hangar. | `Q` / `E` previous or next ship, `G` hangar |
| ③ Piloting and formation | Click 自动领航 to take control of the flagship. Click again to return to autopilot. The adjacent menu offers wedge, line, echelon and diamond formations. | `M` take control, `W A S D` move up, left, down and right, hold `Shift` to boost, `C` change formation |
| ④ Timeline | Drag to seek, select a stage name to jump to it or change playback speed from 0.25× to 4×. | `Space` pause or resume, `←` / `→` skip five seconds, `R` restart |
| ⑤ Lab and console | 物理参数 opens the gravity lab. Adjust mass, spin, angular momentum and the tidal baseline. 舰载控制台 opens the fleet map, ship selection and crossing preview. | `P` lab, `Tab` console, `Esc` close |
| ⑥ Sound and display | Click the speaker to toggle sound. The sliders icon opens quality, music and engine settings. The eye in the lower right toggles the HUD. | `B` performance monitor, `K` HUD-free PNG, `H` hide or show the HUD, `F` full screen |

**Touch controls**　In landscape, tap 自动领航 in the lower left. Drag the left joystick to steer and hold 推进 on the right to boost. To preview the crossing from outside, open 舰载控制台 → 舰队 → 预览穿越. To keep the bridge view, drag the timeline to 01:05 instead.

| Select Wangshu in the hangar and tap 进入舰桥 to board | Watch nearby ships on Jingzhe's bridge radar |
| :---: | :---: |
| ![Wangshu selected in the hangar with nine ship buttons](docs/images/hangar.jpg) | ![The flagship bridge with radar and telemetry](docs/images/bridge.jpg) |
| **Manual flight with the joystick and boost button** | **Orbit and parameter sliders in the gravity lab** |
| ![Touchscreen pilot controls in landscape](docs/images/touch.jpg) | ![Gravity lab showing the trajectory, errors and input controls](docs/images/physics.jpg) |
| **01:28 · Inside the passage** | **01:52 · Looking back at the white hole** |
| ![A first-person view through the colored passage](docs/images/passage.jpg) | ![The fleet after emerging from the white hole](docs/images/exit.jpg) |

## What this project tests in GPT

These checks focus on the problems GPT tackles during development. The browser computes the orbit and renders the scene locally. Web Audio synthesizes the score and engine sounds. The downloaded simulation runs offline without calling GPT.

| Capability | Development task | How to check it |
| --- | --- | --- |
| Mathematical reasoning and numerical methods | Solve the inbound orbit with fourth-order Runge–Kutta (RK4). Check the proper time to the horizon with an [independent integral](src/convergence.js). | Press `P` to open the gravity lab and expand 积分收敛检验. Compare time errors and observed convergence orders across six step sizes. |
| Physical modeling and scientific judgment | Distinguish field strength, tidal acceleration differences and proper acceleration in free fall. Explain [where the Kerr model ends and fiction begins](docs/physics.en.md). | Pause at 00:57 and double the tidal baseline. The tidal difference should double while orbital position and field strength stay fixed. |
| Spatial reasoning and geometric modeling | Build nine distinct hulls with Blender scripts. Check the minimum clearance between each pair of ships throughout the interval between frames. | Press `C` to change formation and `Tab` to inspect the smallest gap. The [spacing test](src/verify-spacing.cjs) checks all 36 pairs. |
| Game design and complex interactions | Coordinate ship selection, cameras, autopilot, manual control and replay so each input changes only the intended state. | With autopilot on, board an escort and press `J` to preview the crossing. You should stay on that bridge. Press `M` to take control and the view should return to the flagship. |
| Visual design and real-time rendering | Render the accretion disk, gravitational lensing, nebulae and bridge instruments with Three.js, WebGL and Canvas. | Press `3` and drag to look for seams in the nebula. Press `2` and check that the instruments stay readable against the bright disk. |
| Algorithm optimization and performance testing | Speed up the black hole shadow calculation, check the result against a reference and measure GPU draw time separately from page frame rate. | The [optics test](src/verify-optics.cjs) found no differences across 1,022,976 quantized radii. Run it again in the [benchmark report](https://lishuiqiao.github.io/interstellar/Horizon-Performance.html). |

This is a single development case study. The measurements describe the numerical accuracy, ship clearances and runtime cost of this implementation. They cannot establish a general GPT score or a ranking across models.

## Local deployment

**Offline**　[Horizon.html](outputs/Horizon.html) runs by itself. You do not need Python, Node.js, Blender or an API key. The benchmark report also works independently. Keep both HTML files in the same folder to use the report's link back to the simulation.

**Local HTTP server**　For development, run the commands below. If you already extracted the ZIP, run just the last line from the project root.

~~~sh
git clone https://github.com/lishuiqiao/interstellar.git
cd interstellar
python -m http.server 8000 --bind 127.0.0.1 --directory outputs
~~~

Open the [simulation](http://127.0.0.1:8000/) or the [benchmark report](http://127.0.0.1:8000/Horizon-Performance.html). The server listens only on your computer. Press `Ctrl+C` to stop it. You can substitute `py -3` on Windows or `python3` on macOS and Linux. To use a static web host, copy the contents of `outputs/` together.

If the scene fails to initialize, check WebGL support and graphics acceleration. For slower devices, open 影音 → 渲染精度 and select 自动 (Auto) or 节能 (Economy). Auto can reduce the internal 3D resolution while preserving the precision of the orbit and collision calculations.

## Experiments to try

- **Tidal acceleration**　Pause at 00:57, press `P` and change the tidal baseline (潮汐基线) from 1,200 m to 2,400 m. With all other inputs fixed, the differential acceleration doubles and the reference orbit stays the same.
- **Integration error**　Expand 积分收敛检验 to compare arrival-time errors, peak residuals and observed convergence orders across six step sizes. Click a step in the first column to apply it. The orbit and the comparison table each have a CSV export.
- **Performance**　Press `B` to inspect frame rate and frame intervals. Open [Horizon-Performance.html](outputs/Horizon-Performance.html) to drag the image comparison slider or use 开始复测 to rerun the shadow benchmark locally. The reported **185.7×** speedup applies only to computing one black hole shadow profile. On the same test PC, mean GPU time for 1080p 3D rendering fell from 1.016 ms to 0.445 ms. Results depend on hardware and refresh rate.

The inbound reference orbit follows an equatorial Kerr trajectory. Manual input moves the flagship within the formation. The passage and white hole are fictional, and the outbound readings sample the reference path in reverse. See [physics, equations and limits](docs/physics.en.md).

## Build and verify

Use Python 3.9 or newer from the project root. The repository includes Three.js, optical constants and ship meshes. The first command builds the simulation. The second rebuilds the report from the supplied measurements and requires a simulation that matches the measured version.

~~~sh
python src/build.py
python bench/report.py
~~~

GitHub Pages serves the root of the [`gh-pages` branch](https://github.com/lishuiqiao/interstellar/tree/gh-pages). Run `python src/pages.py` to stage the simulation as the homepage, the sharing preview and the benchmark report in `work/pages/`. The script only generates files. To update the live site, commit and push all four files, including `.nojekyll`, to `gh-pages`. For a fork, change `BASE` in the script first.

The following tests use Node.js 18 or newer with no npm packages.

~~~sh
node src/verify.cjs
node src/verify-study.cjs
node src/verify-spacing.cjs
node src/verify-optics.cjs
~~~

| Path | Contents |
| --- | --- |
| [outputs/](outputs/) | Standalone simulation, benchmark report and static site entry point |
| [src/](src/) | Orbit solver, formation safety, cameras, shaders, HUD, input and audio |
| [src/Fleet.blend](src/Fleet.blend) · [src/ships/](src/ships/) | Blender scene and nine separate GLB models |
| [bench/](bench/) | Previous version, raw measurements, image comparisons and [reproduction guide](bench/README.md) |
| [src/vendor/three/](src/vendor/three/) | Three.js r160 and its original [MIT license](src/vendor/three/LICENSE) |

Blender is needed only to regenerate ship geometry. Back up any manual edits to `Fleet.blend`, `ships/*.glb` and `mesh.js` before running these commands with Blender 4.5 LTS. The generator rewrites those files.

~~~sh
blender --background --factory-startup --python-exit-code 1 --python src/build_ship.py
python src/build.py
~~~
