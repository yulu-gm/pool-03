# POOL-03 V7 联调约定

基线是 fbb3960。主楼分支用 feature/v7-main-building。保留 V6.3 入口 index.html、构建 tools/package.mjs、资产和 whitebox/v7h 原有测试。V7 使用独立入口 v7.html，运行 npm run dev 后打开 /v7.html。离线构建和主楼测试分别使用 npm run build:v7 和 npm run test:v7。仅在本地开发。

## 代码审查与所有权

V6 的 main.ts 直接导入商场、剧情、输入、渲染和进度，render.ts 同时装入各区光图、反射、探针与材质。simulation.ts 引用多层固定坐标，audio.ts 依赖旧声区，plan.ts 同时描述烘焙几何和碰撞。V6 处在不同的测量基准，直接把它的地图平移会错置镜像层、楼梯和门锁。新入口只复用无关卡依赖的摄像机、工艺和着色器功能。保留先预热可见材质、控制显存、隐区停更和上下文恢复的策略。

| 维护者 | 文件 | 责任 |
|---|---|---|
| 公共架构 | src/v7/shared、v7.html、src/v7/app、tools/v7、bake/v7 下的通用工具 | 坐标、注册表、碰撞与导航注册、渲染和混响、存档格式、接口回归 |
| 主楼 | src/v7/main、assets/v7/main、bake/v7/main、tools/v7/main 及 structure、craft、story 测试 | 6 层 42 室和 A–F、H，含 J 连廊本身 |
| 商场 | src/v7/mall、assets/v7/mall、bake/v7/mall、tools/v7/mall | M1、M2、M−1，K、L、M、N 及商场内部剧情、照明、寻路 |
| 联调用替身 | src/v7/stubs | 只实现接口落点和可回程的设备。真实商场提供者接入时整体撤掉 |

不在共用文件里写区域剧情。新增公共契约或改门边界时，两边先跑 node tools/v7/interfaces.mjs。不要通过重新生成另一方的资产来修接缝。更改白盒后先运行 node tools/v7/survey.mjs，比对清单，确认后追加 --write。生成器只在开发期运行，读取 model、assembly、caseflow，保留商场定位基准，排除商场内部家具和程序。

## 坐标与门

一格在各层尺寸不同。plan.json 已是米制，+Y 向上，北为楼层局部 −Z。Player 脚底为基点，yaw=0 朝 −Z，yaw=−π/2 朝 +X。房间、发光面、碰撞、事件、导航、灯图均在同一层内坐标生成。以 frame(f).world(x,y,z) 合楼，逆向用 .local，朝向用 .heading，套用一次。楼层变换来自 place(f,0)。镜像层需翻回印刷 UV、修正旋向和面绕序。

| 层 | 原点 XYZ | 局部方向 |
|---|---|---|
| L0 | −43, 0, 0 | 恒等 |
| P−1 | −43, −5.45, −14.4 | X 反向 |
| B−2 | −35, −11.65, 1 | 恒等 |
| N+1 | −43, 4.30, 0 | 恒等 |
| H+2 | −39.5, 8.85, 2.7 | X 反向 |
| 00 | −40.0125, −16.2, 38.06 | (x,z) → (−z,x) |
| M1 | 47, −11.65, 6.25 | 恒等 |
| M2 | 51.7, −5.85, −8.8 | 恒等 |
| M−1 | 55.4, −16.2, 10.25 | 恒等 |

M1 三点复核为 phone 西门 (−40.95,5.95) → (6.05,−11.65,12.2)，phone 中心 (−34.3,5.95) → (12.7,−11.65,12.2)，lab 中心 (−23.65,−15.95) → (23.35,−11.65,−9.70)。楼梯首末脚位、全程路径和门扇边界以 links 为准。

| 接口 | 触发与落点 | 保持的状态 |
|---|---|---|
| J | 双向实体连廊，从 ramp 局部 (25.8,0,11.2)，合楼 (−9.2,−11.65,12.2) 走 15.25 m 到 phone 西门。名义开口宽 2.4 m。bay→ramp 与商场回程要求 power | 连续行走。预载接收区，保留方向、速度、光圈和声场过渡 |
| dispatch | 持 night，在 ghost 推开夜班背门，沿 −Z 走过 (13.95,0,−9.608)，单向进入 M−1 sorting 局部 (−8.15,0,9.8) | 门内保留横向偏移、跨线的余步、朝向、蹲姿、自动曝光和 DV 历史。仅能穿过一次 |
| redial | 在 phone 有 night、call 且无 power 时回拨 041，到 L0 desk 局部 (−12.3,0,1.2) | 与 dispatch 同为单向异门。没有反向寻路边 |

J 的合楼交接面为 X=6.05，中心 Z=12.20，地坪 Y=−11.65。西门在 M1 局部面 X=−40.95，中心 Z=5.95，地坪 Y=0。两端各自把走面铺到交接线。V7H 的 2.4 m 为轴网预留，当前联调门框内净宽 2.24 m、净高 2.41 m。J 端套口左右各伸到距中线 1.172 m，包住 52 mm 门边。扶手之间通行净宽 1.64 m。卷帘、开门机构与断电挡体都向 M1 一侧安装。要实测接缝，跑 `node tools/v7/main/threshold-test.mjs` 和 `node tools/v7/main/bridge-test.mjs --play --images`，再从 phone 一侧拉闸折返。

J 两端在送电后能互见。`throughJ` 沿两道净宽 1.91 m 的截面向外延伸视线，再留 3.90 m 的冲刺预取量。侧移超过 4.88 m 的余量才卸载对岸。原地读档和异常落点也先等可见的对面加载完成。这个范围只影响资源驻留，不改变挡体或通行条件。验收用 `node tools/v7/main/j-sight-test.mjs --images` 走双向并检查远处的墙面和两侧门框。

另有主楼内部 waterdoor，power 且 drain 后由 abyss 单向进 linen。所有异门由 crossRift 核验源房间和条件，不加入普通门图。power 是车库总电，l0Fuse 只控制办公室追逐，l0C 控制检修梯。D 要 power，E 要 paper，H 要 mirror。商场可写 repair、film、call、roller、view，共享字段为数值，区域私有键以 mall 或 l0 等前缀隔离。V7 存档独立于 V6，保存合楼脚位、视角、楼层、已访房间、flags、经过时间。不要持久化网格、音频节点或 WebGL 资源。

## 商场接入步骤

商场分支准备好后，在 `src/v7/app/retail.ts` 将唯一的导出换成 `export {mallModules as retail} from '../mall'`。无需改核心注册表、总存档或打包名单。商场分支的 `src/v7/mall/index.ts` 可以按下例接入。注册阶段只声明 ID 和异步函数。没有写好的楼层先省略，联调前请补齐 M1 和 M−1 两个落点。

```ts
import type { Partner } from '../app/providers'
export const mallModules: Partner = add => {
  add('M1',  async () => (await import('./west')).west)
  add('M2',  async () => (await import('./upper')).upper)
  add('M−1', async () => (await import('./lower')).lower)
}
```

以下是 `west.ts` 中各字段的用法。示例省去了实际测量、开口和电话设备，应由商场生成器提供。减号统一用 U+2212。

```ts
import type { ZoneDef } from '../shared/registry'
import { build, roomAt, atReceiver, upperLanding } from './floor-one'
export const west: ZoneDef = {
  id: 'M1', bake: 'mall/west', build, roomAt,
  ambience: { bed: 'plant', wet: .24, decay: 1.5, gain: .22 },
  titles: { phone: '西门电话' },
  entities: [], events: ['redial'],
  approaches: [{ to: 'M2', at: upperLanding, radius: 5 }],
  connect(api) {
    let was = false
    return {
      update(s) {
        const pressed = s.use && !was
        was = s.use
        if (s.room !== 'phone' || !atReceiver(s.feet)) return
        if (s.flags.night && s.flags.call && !s.flags.power) {
          api.prompt('E  回拨 041')
          if (pressed) api.rift('redial')
        }
      },
      restore() { was = false },
    }
  },
}
```

### 坐标、物理和预取

- `build(kit)` 只做确定性生成。打包器、烘焙器和浏览器以相同种子、尺寸和次序调用它。浏览器专用资源在 `prepare`、`wear` 或 `install` 阶段生成，模块顶层不能访问 DOM。`clear` 清理准备阶段的缓存。
- 需要分帧生成时从 `shared/survey` 导入 `staged`，例如 `build: staged(function* (b) { westWing(b); yield; phoneBooth(b) })`。CLI 同步走完同一个生成器，运行时在到达 `yield` 且时间片用满 7 ms 后交还主线程。每个小段仍是同步调用，切勿等全部房间画完才插 `yield`。对同一设计分别测 `measure` 与 `measureLive` 的结果，包含零件顺序、照明图集、碰撞和印刷标记。
- 形体和通行面都在层内以米为单位。`box`、`cyl`、`mesh` 生成画面。`walk` 用中心、脚底高、整宽和整深给支撑面。`block` 用中心和整长宽高给刚体。墙、玻璃、柜子、门扇要显式登记。用 `motion({key,pivot,move,turn},draw)` 把可动网格和碰撞放在一起。状态 0 为初始、1 为完全动作。命名加区域前缀，活动件不投静态烘焙阴影。
- `roomAt(x,z)` 返回白盒房间 ID。`titles` 提供暂停页中文名。导航使用同一份 walk、block 和当前动态几何。Hook 的 `clear(from,to)` 以层内坐标检测实体通行视线，第三参 true 时视线可透过 ID 为 `transom:glass` 的挡体。它仅测线段，玩家、实体宽度要另做扫掠。实体和剧情由区域自己驱动，`entities/events` 列出登记名。
- 每条商场内部实体连通由有且仅有一方生成楼梯、走面与扶手。两端各声明一条本层局部 `approaches`。半径需要覆盖过渡段和预载距离，可用 `when(flags)` 限定。预取仅决定相邻资源的驻留。门锁与走面仍由几何控制。越界时以脚下支撑面的所属层切换。J 由主楼持有，商场只在西端留口并按 power 控制门扇，不给 J 再加一段楼梯或预取边。
- 楼梯切换要覆盖未踏入中间房间的连续换梯。C、D 在 L0 门外共用平台，直接换梯时以脚下实际梯段重新确定两端，保留进度、世界位置与朝向。门槛处恢复旧记录会先等相邻层装好，不要求原地折返。用 `node tools/v7/main/landing-transfer-test.mjs --images` 检验双向换梯、旧档和无调试接口的普通离线页面。不要从最近的 XZ 坐标推断上下重叠的楼层。
- `Regions` 合并同层请求。玩家在预载中折返时，挂载收到中断信号。生成器在下个分帧点退出，已完成解码的位图随即关闭。同层重入会等待上个任务清理完毕，禁止绕过宿主另开上传队列。若 `prepare` 仅部分完成，`clear` 也必须能收尾。独立设备的 `dispose` 不应依赖 `connect` 已经发生。用 `node tools/v7/main/turnback-test.mjs --win --loss` 验证中途离开、再进入与恢复，追加 `--low` 测兼容档。
- `dispatch` 是带实时对侧视图的单向异门。进入夜班分拣室后预取 M−1。按住 E 0.58 秒置 `l0Hatch`，接收层就绪后门才旋开。可以后退或读档。门洞中心与落点由 `shared/dispatch.ts` 和 `shared/world.ts` 定义，两地局部坐标轴平行。`crossRift` 给出基准位姿和 `cut:false`，实际步进由宿主平移。跨过才写入 `l0Posted` 并消耗 `l0Hatch`。不要在商场内自行挪动镜头、重置曝光或播放第二次过门提示。
- 接收侧在 `sorting` 的 z=9.8 附近保留平地和净空。视线朝 −Z，门洞半宽 0.578 米，净高 2.313 米。门后视图共用主相机颜色和深度缓冲，使用宿主标准材质的门洞裁剪。自定义材质应单独检查侧视溢出。预览期不会触发分拣间交互。运行 `node tools/v7/main/night-step-test.mjs` 验证站姿、蹲行、冲刺、往回走和读档，兼容档加 `--win --low`。J 仍按普通通道行走，redial 仍为切镜。
- 经 dispatch 落地时玩家位于 sorting 设备前。接收区应能安全离开。电话真实响铃和 `call` 证据由商场负责。替身上的第二次 E 只给本次 redial 条件，不留 `call` 证据。分拣台到电话的临时跳转只给替身使用。实际路线由商场维护。

### 烘焙与局部反射

L0 夜班入口按打开与封闭分别计算三次漫反射。两次共用相同的光图坐标，闭墙时的常电与备用电可见比例分别存入 `office.circuit.webp` 左右半幅的 alpha，六路供电权重保留在 RGB。主楼执行 `node bake/v7/bake.mjs office` 会一并生成，不要预乘或丢弃 alpha。商场无需增加纹理或修改自己的烘焙流程。

办公室登记台和打字台上方四盏灯使用 `batwing` 蝙蝠翼配光，把部分轴向光送到桌面两侧。其余棱晶灯仍用 `prism`，均可接顺序断电回路。切换配光会改变烘焙校验值。办公室低眩光灯还在对应发光面设置 `Surface.batwing`，使眼睛看向灯盘的方向性与接收面一致。用 `node tools/v7/main/worktop-test.mjs --images` 核对桌面的线性亮度与高光占比，兼容档加 `--win --low`。联调时请保留本区的灯值、曝光目标及灯罩几何在本区目录内。

`node tools/v7/review.mjs phase --light-study` 在本地单文件中按同一帧输出 DV、无滤镜及白模，默认 42 个主楼房间和 A–F、H、J，每处一站。额外附加机位名称可以只检查指定站位。旧包通过 `--target=相对路径` 复查。目录 `checks/v7/phase` 中的 `measure.json` 包含感光前辐亮度分位数、12 × 9 格中位数与曝光控制值，`capture.json` 记录包哈希。数值只帮助定位过亮、糊成一片及接缝问题。需要结合各灯组的通断状态、发光面方向、遮挡和现场截图解释。

- 发光面由 `emitterFrame` 统一生成两条正交的切线，CPU 和 GPU 共用。normal 指向接收面，w 和 d 为切线方向的全长。带 sun 的发光面要与实际洞口对齐，遮光格栅单独建模。标记为 transfer 的面只传递间接光，不应在金属件上显出一道悬空的灯。
- 普通灯板默认漫射。`distribution` 可选 `prism` 棱镜面板、`batwing` 广角棱晶板、`strip` 工业条灯、`pleated` 褶皱灯罩。前三种沿法线和灯具局部轴分配光通量，最后一种另需 `pleatSection` 指定灯罩上下口、灯泡偏移和尺寸。请按制造尺寸填发光面，格栅和壳体实际挡光。褶皱灯罩的几何参数以米计，当前用于固定常电灯。上述配光不能与太阳开口或水下窗口混用。
- 自制弧面用 `mesh`，静态不透明网格默认按实际三角形遮光，详见 `shared/charts.ts` 的 `castsMesh`。用代理遮挡体时把细模的 `shadow` 设为 false，避免重复记入。用 `contact` 指定台面上表面每米的最低采样数。熄灯后仍可见的灯罩可显式给 `density`。`reflectShade` 是配合灯源 ID `shade` 的局部灯具反光，普通黄铜件用常规探针。
- 绕本地 Y 轴转约 90° 的门可设 `swingLight:true`，烘焙器为关门和开门姿态各分配一组接收面。运行时共用铰链进度插值，动态阴影仍需独立处理。该选项不能与 `clip` 或 `carrier` 混用。门侧插销和五金应随同一枢轴转动。
- 带百叶、窗格和拱腹阴影的长墙可用 `Surface.faceDensity` 单独指定受光面的光图密度。索引 0–5 按构件局部 +X、−X、+Y、−Y、+Z、−Z 排列，单位为像素每米。显式指定 32 及以上会在正式烘焙加强直射圆盘和面光源采样。先用白模锁定问题面，避免整层套用。普通面沿用 `density`。
- 有独立加载的楼层挡住窗外日光时，可向该窗的 `Source.sunBlock` 传入层内米制的 `[xMin,yMin,zMin,xMax,yMax,zMax]`。烘焙器在光线穿过窗框后，逐条检查这个外部包围盒与太阳圆盘之间的遮挡。只削减直射光，漫射天光仍按窗口接收。B 梯三扇窗的外部遮挡来自档案室，见 `main/structure/stair-window.ts` 和 `node tools/v7/main/stair-sun-test.mjs`。该参数与 `throughWater`、独立月光和褶布灯罩互斥。
- 多块外部板件用 `Source.canopy`。每项是窗所在层的局部米制包围盒，顺序同 `sunBlock`，最多 256 个。它可与 `throughWater` 共存，与单个 `sunBlock` 互斥。坐标转换见 `main/pools/overhang.ts`，P−1 的局部 X 与世界 X 相反。楼板遮断窗外直射光，漫射亮度用板底与开阔天空的比值 0.34 近似。楼板轮廓、标高或房间顺序变更后重新验证关联区域的烘焙。可运行 `node tools/v7/main/pool-sun-test.mjs` 校验光路。
- 03 南窗与 25 米池借光窗的固定下沿分别距当地走道 0.752 和 0.514 米。五道不锈钢护杆的中心高 1.043 米，已注册实体碰撞。188 斜天窗及 07 东窗的反射路径由酒店模块独立生成。使用 `node tools/v7/main/collector-test.mjs --play --loss` 验证遮挡和两个观察方向，兼容路径加 `--win --low`。
- 仅有固定日照的光图可对所有 `sun` 洞口统一设置 `fixedSun:true`，辅助层此时记录直射遮罩，不能再分出应急通道。最多两种互不重叠的方向，`sunPower` 范围为 0–6.35。透水日照用 `throughWater` 写入层内 XZ 边界 `l,r,t,b` 以及 `level,bottom`。同一张图只可指定一组水域、介质与入射方向，保持水位不动。清水厅使用 `throughWater.clear`，与 00 夜池分别按各自的介质参数烘焙。修改水质需要同步修改 `main/pools/data.ts`、`bake/v7/transport.cpp`、光图校验和相关光学测试。`P−1` 的 03 厅示例会沿空气和水中两段射线检测遮挡，另给少数上岸受光面保存反照可见性。此选项不会为新场景自动创建可动水面。
- 主楼 03 厅在光图末尾反照带的前 82 行内复用绿、蓝和 Alpha 三个通道。绿色为太阳圆盘通过比例，蓝色为透过水面的余弦加权天空视角系数的平方根。510 × 320 个采样分成四条，沿折叠处复制相邻条带的边缘像素。红色仍按原接收面的 UV 保存墙面反照。Alpha 以 1 为无光，按 254 级记录入射到池底的直射光，已包含折射和界面损耗，水中吸收由着色器另算。打包必须保留非预乘的无损数值，不能将它当作不透明度。光图不启用多级纹理。与之独立的摄影者阴影使用同一张 128 或 256 像素投影图，直接光取原尺度，水面反照按传播距离和入射角滤波。通过 `node tools/v7/main/entry-test.mjs` 及 `--low` 校验真实显存内容、阴影和水面以外的对照。商场不需要预留水面通道。
- 针对金属、玻璃和漆面近景，可在 ZoneDef 增加 `probes: [[x,y,z,radius]]`。每个位置在本层空气中，用层内米制坐标，半径不可跨过遮挡物。每个光照组最多 63 个采样点，灯具上限为 1023。程序在同一光图上追踪三档粗糙反射，每层只有一张附加小图，兼容模式跳过普通探针和方向数据的显存上传。
- 需要让掠射光照出墙纸压花、砖缝或木料倒角时，可同时设 `directional:true` 和 `probes`。这会将静止、不自发光且未印字的箱形面按面积分配方向采样，在原 `.probe.webp` 末尾追加最多 512 × 512 像素。数据由 `bake/v7/oblique.cpp` 结合直射和反弹光生成，记录法线偏转对照度的局部影响，运行时仍用原遮挡、投影和断电信号。清单的 `probe.revision` 为 2，`probe.gradients` 保存布局校验码、行数、面数和采样数。未设置的区域继续使用版本 1。兼容模式跳过方向采样。H 轿厢的灯和饰面随同一 `liftTravel` 骨架平移，可以在轿厢参考系下使用这套数据。独立滑动的按钮和门扇不参加。变更后运行 `node tools/v7/main/incidence-test.mjs`，加 `--play` 对照无滤镜与白模。开发模式可在 `await poolQA.wait()` 后用 `poolQA.relief(0)` 暂停当前常驻区的方向响应，用 `poolQA.relief(1)` 恢复。
- 需要摄影者遮住近处室内灯时，在方向场基础上选择 `practical:true`。主楼九组均开启，商场可按层独立选择。每组上限 255 盏，探针图升为版本 5。方向场上方追加同尺寸的两组灯号和直射份额。遮挡只改变相应灯具到接收面的直射量，单独处理日光、应急灯和反弹光。应急光较强时占用第二个灯号。地毯正面和带 `flatReceiver` 标记、按顶面取样的穿孔地坪也可接收。对旧图加上此属性后用 `npm run bake:v7 -- office --probes --compact` 重建附加数据，`--compact` 复用同一临时文件组，同一输出目录按顺序执行。
- 车库采用可选的 `ZoneDef.air`。在有 `directional` 和 `probes` 的层上设置 `{lo:[x,y,z],hi:[x,y,z],rows:84,density:0.00235}`，两个角点按层内米制，`rows` 为 Z 向 4–256 格，`density` 是每米消光系数，范围 (0, 0.012]。探针图版本 6 在固定窗景之后、地坪光源索引之前，增加 128 × 4 × rows 的室内光场。RGB 储存常电分量，A 储存第 7 路钨丝应急灯分量。适用于室内两路供电，独立追逐灯组、日光束、水下散射另行处理。用 `--probes` 重烘探针。低配保留原路径，不启用空气积分。用 `poolQA.air(false)` 锁定机位对照。商场无须开启。
- 宿主只给脚下模块绘制，近身遮挡从镜中角色共用骨骼，最多四个视角在一次提交内完成。低配档、水下和躲藏时关闭此项。强逆光仍由独立太阳投影处理。通过 `?qa` 下的 `poolQA.practical(false)` 和 `poolQA.practical(true)` 比较同一帧，`poolQA.draw('clean').localCast` 可查归属和视角数。`node tools/v7/verify.mjs shadow` 覆盖姿势、走动与接缝。改动角色拓扑时用 `node tools/v7/main/tailor-shadow.mjs --write` 重建索引。比较太阳遮挡前后请在第二帧调用 `poolQA.draw('clean',true,true,true)` 保持上一帧测光，并用 `tools/v7/main/linear.mjs` 读取实际输入。
- B−2 控制室地砖的共同定位点和 304.8 mm 砖距见 `main/plant/resilient.ts`。维修砖与地坪着色器共用参数，`main/maintenance-test.mjs` 会核对 24 块补砖、汽车与推车轮距、通行与车轮净距。
- 仅在本层局部标高 0 米的硬质地坪可选 `reflectFloor:true`。它在带方向光数据的探针图底部附加逐灯可见性，探针版本升为 3。现有实现用于 B−2，参考 `main/plant.ts`。兼容档不读取这组数据。不需要此效果的层不要开启。用 `poolQA.floorSpec(false)` 与 `poolQA.floorSpec(true)` 对照地坪反光，`node tools/v7/main/slab-test.mjs` 核对梁柱与车后遮挡。
- 高窗、幕墙如需连续的室内倒影，可在同一光照组的多块玻璃上复用一组 `reflectionBox: [xMin,yMin,zMin,xMax,yMax,zMax]`，并开启方向和反射探针。上下限用本层米制坐标，六个面都应在窗玻璃以外，必须有序且逐项一致。H+2 的 `hotel/windows.ts` 有示例。反射图版本 4 把 168、84 和 42 像素的六面投影写入同一张图的 462 行中，位于近处采样点之后。兼容模式仅上传这一段，约 924 KiB。运行时用视线反射方向与固定盒面的交点查图，不需要在每扇玻璃后放置相机。它记录静物和当时烘焙的灯光，不反射后来移入的人或物。镜门、积水和中庭地坪继续使用有可见性判断的动态倒影。
- 装好后用 `node tools/v7/main/elevation-test.mjs --images` 与 `--win --low` 检查双方位、移动视差、乳白球灯和远端客房对照。实机可在 `?qa` 调用 `poolQA.facade(false)` 和 `poolQA.facade(true)` 切换当前各层的静态盒投影。窗外物体、材质、主灯或玻璃安装位置变化后重烘整层。仅改投影盒边界可使用 `node bake/v7/bake.mjs hotel --probes`。
- `tintedSun:true` 标识只有远处光盘、无近场灯光的方向源。00 用它传入有颜色的月光，`power` 为零。所有光盘都使用此标记且 `sunPower` 不超过 1.5875 时，方向通道精度为 0.0125。窗洞和遮挡仍由实际构件决定。
- 花墙纸用 `wallpaper: {roll, width, height, contrast}`。函数 `roll()` 在本区载入时生成一块可无缝重复的灰度 Canvas，宽高为图案循环对应的实际米数。明暗取红通道，另外两通道由运行时存放纸面坡度。以层内坐标连续铺贴，转角、分墙和门头沿共用基准接缝。参考 `src/v7/main/hotel/wallcovering.ts`。仍可由每一面墙各自决定纸底色。材质和整图随所在区域释放。
- 改动构件、灯具、光阑或解算版本需重烘所属层。只移动反射采样点时，可以用 `npm run bake:v7 -- office --probes`，商场加 `--mall` 并换成本方烘焙名。命令校验原始光图、读取现有数据并更新本层 `.probe.webp` 和清单，尺寸、灯板和遮挡回归用 `node tools/v7/main/aperture-test.mjs` 与 `node tools/v7/main/probe-test.mjs`。
- 进入夜班异门只暂停 L0 追逐。已合闸且未开 C 时，回拨落地或跨过单向推杆会恢复，保留之前取得的钥匙和调查记录。商场无需自行启动主楼追逐或改写 l0 字段。

### 更新、资源和存档

1. 宿主按需加载。重复请求合并，撤销后晚到的对象立即释放。`connect(api)` 每次挂载一次，`update(frame)` 接收当前活动层脚位、时间、按键、共享进度及 `motion`。按 `dt` 推进状态，允许重置时 dt 为零。`use` 是按住状态，单次动作请自己检测按下沿。预载层不会替玩家触发剧情。可通过 `objective`、`prompt`、`narrate`、`sound`、`rift` 反馈。禁止直接改玩家世界坐标来模拟跨楼。
2. `render(frame)` 是当前可见活动层的绘制前回调。公共材质使用 `kit.ts` 的 Finish，颜色为 sRGB，粗糙度 0–1。`light` 的面积为 w × d，发光面贴灯罩出光侧，power=1 约为标准双管灯。回路 0 普通，1–6 为办公室顺序灯，7 应急，8 日光，9 持续。每层独立的 `circuits[0..9]` 调发光和对应通道，办公室另有逐灯比例图。一般烘焙图只分常电和应急，不会自动烘出十份独立间接光。局部 `exposure` 为正增益，宿主限幅后连续过渡。异门清对焦和曝光时间历史。
3. `wear` 可返回本层磨损图与覆盖范围。独立动态设备用 `install(root,time,low)` 返回 Extra 数组。每件设备交给宿主一个小纹理、着色材质、`update(motion)` 和 `dispose()`。宿主预热材质、排队上传贴图、恢复上下文及清理纹理和材质，设备释放自己的几何、监听和定时器。不要另起主循环。离开视野后停更动态贴图和反射。兼容档限制分辨率和上传频率。
4. `ambience` 指定循环、混响湿声、衰减秒数及增益。`ambienceAt(room,flags)` 可按房间切换。自有录音放 `assets/v7/mall/`，例如 `beds:['v7/mall/west']` 对应 west.mp3。空间音效 `sound({cue,at,gain})` 用层内米制坐标。各区资源名只允许本区前缀和字母、数字、下划线、短横线。
5. `snapshot` 返回独立可序列化快照。卸载、手动暂停或自动存档会调用。重新挂载、读档与新开局都调用 `restore`，undefined 表示复位。`dispose` 在移除刚体、网格和纹理前调用。跨区条件写入数值 flags，私有对象保存在 scenes[楼层 ID] 中。

暂停后从「操作」导出当前 V7 记录为本地 JSON。另一份离线文件的标题页或暂停页都能导入，先展示位置和计时。取消时不写入。导入会核对版本、数值、结构、走面和身体净空，成功后才替换本地记录，失败回到原记录。商场快照须为有限数值和可序列化数据组成的普通对象，避免使用保留属性名。文件上限 1 MiB，嵌套深度至多 32。存档不会上传。跑 `node tools/v7/main/backup-test.mjs --play --images` 检验，另加 `--touch` 复测触屏。

6. `visited` 记录到访，`clues` 记录已实际显示至少 1.2 s 的房间提示，旧档缺失时按空表处理。`crouched` 保留低洞下的身体姿态。不要在转场、攀梯、移动轿厢、藏入与离开设施的中间态、熄灯演出或被捕瞬间覆盖最后一个稳定档。`save()` 在这些情况返回 null，等待下一个有效快照。

加载期间如果驱动连续 45 秒不返回编译就绪状态，可在当前页选择「以兼容模式继续」。它会分帧续载，保留调查和位置。上下文恢复会废弃旧的等待队列。由 `node tools/v7/driver-test.mjs` 检查该路径。

### 本地验收

| 操作 | 命令与产物 |
|---|---|
| 安装依赖与开发 | `npm ci`，`npm run dev` 后访问 `/v7.html`。已有正式烘焙图，无需为试玩安装编译器 |
| 核对主楼与白盒 | `node tools/v7/survey.mjs`、`node tools/v7/interfaces.mjs`、`node tools/v7/contract.mjs`。最后一项仅装三个空提供者，检查所有权、普通预取、卸载和读档 |
| 独立烘焙 | 使用 C++17 和支持无损 WebP 的 FFmpeg，可用 CXX 与 FFMPEG 环境变量指定程序。`npm run bake:v7 -- office`，商场为 `npm run bake:v7 -- --mall west`。后者只解析商场提供者 |
| 几何和质量校验 | 加 `--inspect` 只测量，加 `--verify` 查尺寸、校验值、质量和字节。未指定名称时仅处理本方全部图。未安装商场时 `--mall` 会明确报没有光图 |
| 试烘 | 加 `--draft` 或 `--review` 将结果隔离在 bake/tmp/v7/各区/draft 或 review，正式构建不会读它们。最终图写入 assets/v7/各区 |
| 联调构建 | `npm run build:v7` 生成 dist/POOL-03-V7.html，内嵌所有已注册的资源。默认只装主楼与两个小替身 |
| 主楼独立构建 | `npm run build:v7 -- --main-only` 生成 dist/main/POOL-03-V7.html。即使联调入口已改接真实商场，也只解析两个替身 |
| 调试入口 | `/v7.html?qa` 或离线文件加 `?qa`，低配加 `&low`。控制台调用 `await poolQA.place('M1',[-35.45,1.58,-3.62,-35.45,1.4,-5],{night:1})`。数组前后三项是层内眼位和目标点。先 `await poolQA.wait()`，再依次 `poolQA.draw('clean')`、`poolQA.draw('clay')`、`poolQA.draw('dv')`。调试存档与普通试玩隔离 |
| 主楼审片 | `node tools/v7/review.mjs review --album` 完成后执行 `node tools/v7/album.mjs review`，打开 `checks/v7/book/index.html`。`node tools/v7/album-test.mjs checks/v7/book/index.html --all` 校验本地打开、尺寸和解码。目录中的 images 与 capture.json 随页一起传递。机位数据使用绘制时的光心、姿态和实际镜头倍率。三张原片的光心、视角和游戏时刻逐值一致才会保存。新机位加入 `tools/v7/details.mjs`，按实测所在房间在 `tools/v7/album/list.mjs` 登记。只看一处时可用 `node tools/v7/review.mjs spot desk dawn03 guest501` |
| 光照复核 | 准备两份固定文件名的 V7 包。用 `node tools/v7/review.mjs earlier --photometry --target=旧包路径` 和 `node tools/v7/review.mjs later --photometry` 分别采集 70 组。构建 V6.3 后用 `node tools/v7/main/legacy-view.mjs` 采集 21 个独立参考。执行 `node tools/v7/album/compare.mjs earlier later` 并运行 `node tools/v7/album/compare-test.mjs checks/v7/comparison/index.html --all` 离线逐张解码。滑动分屏要求两版 V7 的机位、时间和镜头一致。V6 仅并排参考，图中亮度差来自各自场景及相机 |
| 分段复测 | `node tools/v7/main/detours-test.mjs` 先单独打主楼包，从九个真实通关存档派生 21 段折返、未解锁、逆序和旧档复测。执行 `node tools/v7/main/detours-test.mjs --reuse --images nested` 单独复跑 C、D 平台，脚本会核对存档对应的整包哈希。只在当前构建使用联调替身时可加 `--current`。结果在 `checks/v7/detours*/summary.md` |
| 通行回归 | 在 Chrome 跑 `node tools/v7/pilot.mjs` 和 `node tools/v7/main/choices-test.mjs --compare`。在真实商场分支给这两项增加 `--main-only` 即可测试独立包。前者用替身检查 J 正反、派工、模拟响铃与回拨。后者专测不经过商场的主楼路线。商场自己的完整流程测试由 tools/v7/mall 维护 |

在 `?qa` 模式里，`poolQA.state()` 给出本地脚位、世界脚位、活动层、支撑面、进度标记和反射情况。`poolQA.step(60,{forward:1},true)` 按 60 Hz 模拟一秒并逐帧绘制。`poolQA.submissions()` 采集一帧的实际提交，`eye` 区分主相机与其他视图，`poolQA.sensorInput()` 提供滤镜前的纹理句柄，读回示例见 `tools/v7/main/linear.mjs`。普通试玩不挂这些入口。

回归时先构建，再运行 `node tools/v7/verify.mjs whitebox logic walk`，其余组可单独选 `office hotel stairs locations waters shadow lighting sight streaming performance`。`all` 串行运行全部组，结果在 `checks/v7/verification/`，每组记录开始时间、命令、退出码和日志，浏览器组另记包体和 SHA-256。运行中保持离线文件不变。性能组单独复测，避开烘焙、其余浏览器和屏幕录制。Win32 路径模拟无法替代 Windows 实机验证。

水面与交互共用碰撞场景。普通 `line` 仍检查整个护栏包围盒，`line(...,margin,'water')` 只在检查倒影时允许光线穿过 P−1 的三类开敞护栏。两片水面同时可见时，共用宿主的第二块反射目标。可用 `node tools/v7/main/water-entry-test.mjs --play --profile --loss` 检查 A、B 梯口、深池前后、排水前后及上下文恢复。新增商场水景需由宿主注册可见范围，保留现有 J 口的剔除测试。

合并前重做双侧首末步、关门退回、加载途中折返、异常条件不足与异门读档，核对同机位中性光照、无滤镜与 DV。两方在同一组开发坐标下核验后，才替换交接端的测试夹具。
