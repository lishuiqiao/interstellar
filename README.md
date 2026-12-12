# 视界远征 · Horizon Expedition

**[▶ 在线体验](https://lishuiqiao.github.io/interstellar/)** · [在线性能报告](https://lishuiqiao.github.io/interstellar/Horizon-Performance.html)　｜　**简体中文** · [English](README.en.md)

[下载项目 ZIP](https://github.com/lishuiqiao/interstellar/archive/refs/heads/main.zip) · [九舰图鉴](docs/images/fleet.jpg) · [性能复测](bench/README.md)

这是一个 **GPT 6.3 Astra 测试项目**。一支由九艘飞船组成的舰队在 150 秒内接近旋转黑洞、越过视界，再从虚构的白洞驶向另一片星域。你可以登上任一艘舰的舰桥，也可以接管旗舰，在飞行中调整黑洞参数，观察轨道、引力和潮汐读数的变化。

**核心问题是，GPT 能否把数学推理、空间建模和游戏设计结合起来，做出一套可操作、可验证的实时模拟？** 比如，你在黑洞附近突然变阵，九艘舰要保持安全间距，舰桥雷达上的位置也要和舷窗外的景象对得上。详见[六项能力与验证方法](#gpt-能力测试)。

## 第一次飞行

1. **[打开模拟网页](https://lishuiqiao.github.io/interstellar/)**，无需登录或安装。舰队自动起航，默认静音。手机建议横屏。想离线体验，可以[下载 ZIP](https://github.com/lishuiqiao/interstellar/archive/refs/heads/main.zip)，解压后双击 `outputs/Horizon.html`。
2. 点击一艘飞船进入舰桥，或按 `2` 登上旗舰。点击右上角扬声器开启声音。
3. 按 `J` 跳到 **01:05**，保留当前视角，约 13 秒后越过外视界。抵达 **01:38** 时按 `1` 切回跟拍，观察整支舰队驶出白洞。

![舰队飞行界面，数字 1 至 6 分别标出视角、选舰、驾驶与编队、航程、控制台和影音设置](docs/images/flight-guide.jpg)

## 看图操作

上图是运行中的网页截图。黄色编号仅用于说明。[查看无标注画面](docs/images/horizon.jpg)

| 图中位置 | 鼠标或触屏操作 | 键盘 |
| --- | --- | --- |
| ① 切换视角 | 点击顶部的舰队跟随、舰桥视角或自由视角。拖动环视，滚轮或双指缩放。自由视角下双击空白处恢复自动环绕。 | `1` 跟随、`2` 舰桥、`3` 自由 |
| ② 选择飞船 | 点击舰体进入它的舰桥。图中标出的是开阳号。也可以从舰名菜单或三维舰库选舰。 | `Q` / `E` 上一舰或下一舰，`G` 打开舰库 |
| ③ 驾驶与编队 | 点击「自动领航」接管旗舰，再点一次交还控制。旁边的菜单可切换楔形、横列、梯状和菱形。 | `M` 接管，`W A S D` 升降和左右移动，按住 `Shift` 推进，`C` 换编队 |
| ④ 航程与回放 | 拖动时间轴，点阶段名称跳转，或点倍速菜单选择 0.25× 至 4×。 | `空格` 暂停或继续，`←` / `→` 跳转 5 秒，`R` 重播 |
| ⑤ 实验室与控制台 | 「物理参数」可调整质量、自旋、角动量和潮汐基线。「舰载控制台」可查看队形、选舰和预览穿越。 | `P` 物理，`Tab` 控制台，`Esc` 关闭 |
| ⑥ 影音与显示 | 点扬声器开关声音，点滑杆图标调画质、配乐与引擎音量。右下角眼睛图标可隐藏和恢复界面。 | `B` 性能仪表，`K` 保存无界面 PNG，`H` 隐藏界面，`F` 全屏 |

**触屏提示**　横屏时点左下角「自动领航」，左手拖动摇杆，右手按住「推进」。想直接看穿越，打开「舰载控制台 → 舰队 → 预览穿越」，画面会切回舰队跟随。想保留第一人称可在舰桥直接拖动时间轴到 01:05。

| 从舰库选择望舒号，点击「进入舰桥」 | 在惊蛰号舰桥观察雷达和邻舰 |
| :---: | :---: |
| ![三维舰库中的望舒号及九艘舰艇的选择按钮](docs/images/hangar.jpg) | ![惊蛰号前方的吸积盘、舰桥雷达和遥测仪表](docs/images/bridge.jpg) |
| **触屏接管后的摇杆与推进键** | **引力实验室的轨道和滑杆** |
| ![触屏横向布局，左侧摇杆、右侧推进](docs/images/touch.jpg) | ![引力实验室，轨道、误差和可调参数](docs/images/physics.jpg) |
| **01:28 · 从舰桥穿过时空通道** | **01:52 · 从舰外回看白洞** |
| ![第一人称穿越彩色通道](docs/images/passage.jpg) | ![白洞外流阶段的舰队跟随镜头](docs/images/exit.jpg) |

## GPT 能力测试

这六项测试关注 GPT 在开发过程中如何解决问题。飞行时，浏览器在本地计算轨道、绘制画面，并用 Web Audio 合成配乐与引擎声。下载后可离线运行，全程无需调用 GPT。

| 能力 | 开发任务 | 如何验证 |
| --- | --- | --- |
| 数学推理与数值计算 | 用四阶龙格–库塔法（RK4）求解入射轨道，再用[独立积分](src/convergence.js)核对到达视界的固有时。 | 按 `P` 打开引力实验室，展开「积分收敛检验」，比较六档步长下的时间误差和收敛阶。 |
| 物理建模与科学判断 | 区分引力场强、潮汐加速度差和自由落体的固有加速度，说明[克尔轨道与科幻通道的边界](docs/physics.md)。 | 在 00:57 暂停，将潮汐基线加倍。潮汐差应翻倍，轨道位置和场强应保持不变。 |
| 空间推理与几何建模 | 用 Blender 脚本建立九个独立舰体，检查变阵时每对舰船在相邻两帧之间的最小净距。 | 按 `C` 变阵，再按 `Tab` 查看最小净距。[避碰测试](src/verify-spacing.cjs)会逐一检查 36 对舰船。 |
| 游戏设计与复杂交互 | 协调选舰、视角、自动领航、手动驾驶和回放，让每项操作只改变预期的状态。 | 在自动领航时登上护航舰，按 `J` 跳到穿越前，应留在原舰桥。再按 `M` 接管，视角应切回旗舰。 |
| 视觉设计与实时渲染 | 用 Three.js、WebGL 和 Canvas 绘制吸积盘、引力透镜、星云与舰桥仪表。 | 按 `3` 拖动环视，检查星云是否有接缝。再按 `2` 进入舰桥，观察强光下的仪表是否清晰。 |
| 算法优化与性能验证 | 加速黑洞阴影轮廓计算，检查优化是否改变结果，并分别测量三维绘制耗时和整页帧率。 | [光学测试](src/verify-optics.cjs)比对了 1,022,976 个量化半径，差异为 0。可在[性能报告](https://lishuiqiao.github.io/interstellar/Horizon-Performance.html)中复测。 |

这些结果衡量的是本项目的数值精度、避碰表现与运行开销。单个开发案例不足以给 GPT 的通用能力打分或对不同模型排名。

## 本地部署

**离线运行**只需要 [Horizon.html](outputs/Horizon.html) 这一个文件，不需要 Python、Node.js、Blender 或 API 密钥。性能报告也可以单独打开。把两份 HTML 放在同一目录，就可以从报告进入模拟。

**本地 HTTP 服务**适合开发和测试。在终端执行以下命令。已下载 ZIP 的用户可直接在解压出的项目根目录执行最后一行。

~~~sh
git clone https://github.com/lishuiqiao/interstellar.git
cd interstellar
python -m http.server 8000 --bind 127.0.0.1 --directory outputs
~~~

打开 [模拟网页](http://127.0.0.1:8000/) 或 [性能报告](http://127.0.0.1:8000/Horizon-Performance.html)。服务仅监听本机，按 `Ctrl+C` 停止。Windows 可用 `py -3`，macOS 或 Linux 可用 `python3` 代替 `python`。如需自行部署到静态服务器，复制整个 `outputs/` 目录即可。

若初始化失败，请先确认浏览器支持 WebGL 并启用图形加速。帧率偏低时，在「影音 → 渲染精度」选择「自动」或「节能」。自动模式会降低内部三维分辨率，轨道积分和舰体间距计算保持原精度。

## 做一次可复现的实验

- **潮汐差**　航程进行到 00:57 时暂停，按 `P`，将潮汐基线从 1,200 m 改为 2,400 m。保持其他参数不动，潮汐加速度差会翻倍，参考轨道保持不变。
- **积分误差**　展开「积分收敛检验」，比较六档步长的到达时间误差、最大残差和观测阶。点击左列切换步长，按需导出轨道或对照 CSV。
- **运行性能**　按 `B` 查看帧率和帧间隔。打开 [Horizon-Performance.html](outputs/Horizon-Performance.html) 可拖动画面对照线，并在本机复测阴影算法。报告中的 **185.7 倍**只对应一次黑洞阴影轮廓计算。相同测试机上，1080p 三维绘制平均耗时由 1.016 ms 降到 0.445 ms。不同设备和刷新率会影响结果。

入射段采用克尔黑洞赤道面参考轨道。手动驾驶改变旗舰在局部编队中的位置。通道与白洞出口是科幻设定，出射读数来自反向采样。详见[模型、公式与限制](docs/physics.md)。

## 从源码构建与验证

在项目根目录使用 Python 3.9 或更新版本。Three.js、光学常量和舰体网格已随仓库提供。第一条命令生成模拟网页，第二条使用随附的测量数据重建报告，要求模拟网页与测量时的版本一致。

~~~sh
python src/build.py
python bench/report.py
~~~

在线版从 [`gh-pages` 分支](https://github.com/lishuiqiao/interstellar/tree/gh-pages)的根目录发布。运行 `python src/pages.py` 可在 `work/pages/` 生成站点文件，含直接启动模拟的首页、分享预览图和性能报告。脚本仅生成文件。更新线上版本时，将该目录中的四个文件（包括 `.nojekyll`）提交并推送到 `gh-pages`。如果在自己的仓库部署，请先修改脚本中的 `BASE`。

使用 Node.js 18 或更新版本执行以下独立测试，无需安装 npm 包。

~~~sh
node src/verify.cjs
node src/verify-study.cjs
node src/verify-spacing.cjs
node src/verify-optics.cjs
~~~

| 路径 | 用途 |
| --- | --- |
| [outputs/](outputs/) | 可直接运行的模拟网页、性能报告与静态站点入口 |
| [src/](src/) | 轨道积分、编队避碰、镜头、着色器、仪表盘、输入和音频 |
| [src/Fleet.blend](src/Fleet.blend) · [src/ships/](src/ships/) | Blender 九舰工程和九份独立 GLB |
| [bench/](bench/) | 上一版基线、原始测量、画面对照与[复测说明](bench/README.md) |
| [src/vendor/three/](src/vendor/three/) | Three.js r160 和原始 [MIT 许可](src/vendor/three/LICENSE) |

只有修改舰体几何时才需要 Blender。使用 Blender 4.5 LTS 重新生成前，先备份手工修改过的 `Fleet.blend`、`ships/*.glb` 和 `mesh.js`，脚本会重写这些文件。

~~~sh
blender --background --factory-startup --python-exit-code 1 --python src/build_ship.py
python src/build.py
~~~
