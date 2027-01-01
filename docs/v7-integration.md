# POOL-03 V7 · 主楼与潮汐广场接入约定

白盒基线为 `fbb3960` 的 [V7H](../whitebox/v7h/README.md)。工作分支为 `feature/v7-main-building`。这一轮交付[首层实景和验收记录](v7-mall-phase1.md)、M2 与 M−1 通行白模、跨区适配层及三处主楼替身。主楼六层由主楼开发者维护。V6.3 的入口、构建、资产和存档保留独立。

## 本地运行

使用 Node.js 24 和锁文件安装依赖，运行 `npm run dev:v7`。默认端口为 5177。离线验收用 `npm run build:v7` 生成 `dist/POOL-03-V7-M1.html`，可直接在支持 WebGL 2 的浏览器打开。离线版内嵌所有字节，仍按需创建楼层、上传图像和释放显存。开发服务器会按模块分开加载。

| 本地入口 | 用途 |
| --- | --- |
| [v7.html](http://127.0.0.1:5177/v7.html) | 商场独立起点，默认位于喷泉厅并假定主楼已送电。普通入口优先继续存档。加 `?new` 忽略旧进度，下一次保存会覆盖此槽 |
| [装卸道](http://127.0.0.1:5177/v7.html?entry=ramp) | 从已送电的 B−2 测 J 双向步行 |
| [夜班](http://127.0.0.1:5177/v7.html?entry=night) | 从未送电的 L0 夜班背门出发，实走 dispatch、维修单、二层试映、来电和 redial |
| [固定起点](http://127.0.0.1:5177/v7.html?scene=operator&view=clean) | `scene` 选 [机位](../src/v7/mall/views.ts)，`view` 选 tape、clean、clay，`compat=1` 强制使用低显存路径 |
| [自动验收](http://127.0.0.1:5177/v7.html?qa) | 仅此参数开放 `window.__v7`。用 `stats()` 读取实际站位、加载和绘制信息，`await shot('court','clean')` 在固定机位冻结演出。此模式不代表普通玩家可用的传送方式 |

`entry`、`scene`、`qa` 入口隔离正常存档。键鼠用 WASD 移动、Shift 跑动、鼠标环视、滚轮变焦、X 或 E 操作、F 机灯、V 切换画面、M 静音、Esc 暂停。版本使用 4∶3 取景。clean 保留测光、线性照明、接触阴影和显示映射，跳过 DV 编解码。clay 用中性材质检查遮挡与照明，关闭镜像。它沿用同一份烘焙，保留原材质的间接反色。

## 先看现状

- V6.3 的 [main.ts](../src/main.ts) 一起创建 plan、walker、soundStage、renderer 和两套剧情，启动时也要预读整馆贴图。[render.ts](../src/render.ts) 的材质、反射和遮挡查询绑定原平面。旧商场以 (106,0,−9) 定位，二层高差 5.2 m，V7H 改为 (47,−11.65,6.25) 和 5.8 m。直接替换坐标会让碰撞、反射探针、烘焙图和剧情同时错位。
- 保留 V6.3 的独立发布路径、`src/galleria/`、旧存档和商场独立线索。V7 可单向引用稳定原语，包括 Joinery、摄像机 GLSL、程序噪声、分帧材质预热和已有拟音。旧图集 UV 由旧构造顺序决定，禁止跨几何套用。
- [revision.js](../whitebox/v7h/revision.js) 覆盖初始布局。房间和门来自 [model.js](../whitebox/v7h/model.js)，合楼标高来自 [assembly.js](../whitebox/v7h/assembly.js)，路径来自 [mallConnections.js](../whitebox/v7h/mallConnections.js)，条件来自 [caseflow.js](../whitebox/v7h/caseflow.js)。`tools/v7/survey.mjs` 只在离线开发时读白盒，运行时不实例化 87 个房间。修改基线后一起更新生成物并复跑回归。

## 文件所有权

| 目录 | 负责人与边界 |
| --- | --- |
| `src/v7/shared/`、`src/v7/entry.ts`、`src/v7/areas.ts`、`src/v7/style.css`、`v7.html`、`tools/v7/` 根目录 | 公共接口、注册表、摄像机、输入、音频、存档、跨区与验证。首轮提供适配层，后续由主楼公共技术负责人协调改签名 |
| `src/v7/main/`、`assets/v7/main/`、`bake/v7/main/`、`tools/v7/main/` | 主楼开发者独占。主楼开始接入时替换占位注册即可 |
| `src/v7/stubs/` | 仅供单区运行的 ramp、ghost、desk 测试替身，不承载正式办公室剧情 |
| `src/v7/mall/`、`assets/v7/mall/`、`bake/v7/mall/`、`tools/v7/mall/` | 商场开发者独占。M1 负责 J 连廊与 K/L/M/N 连接实体，M2、M−1 各自接落地面并提供 12 和 13 个房间的白模、碰撞与必要的剧情条件 |
| `src/galleria/`、原版入口与 `whitebox/v7h/` | 已有游戏和设计来源，接入不写入 |

区域间通过 [contract.ts](../src/v7/shared/contract.ts)、[world.ts](../src/v7/shared/world.ts) 和存档共享字段通讯。不要从对方场景 import 私有模型、资产或剧情对象。新公共 API 应同时保留两个单区测试入口。

## 统一坐标

Three.js 右手系，1 单位等于 1 m，Y 向上，平面东 +X、北 −Z。所有房间、AABB、导航、脚底位置和区域内音源都用所属层的局部米制坐标。摄影机、监听器和渲染使用世界坐标。只在边界调用 `world`、`local` 或 `align`，不叠加白盒演示层距。朝向 yaw 为世界弧度，0 面向 −Z。

| 层 | 世界原点 (x, y, z) | 附加变换 |
| --- | --- | --- |
| H+2 | (−39.5, 8.85, 2.7) | X 镜像 |
| N+1 | (−43, 4.30, 0) | |
| L0 | (−43, 0, 0) | |
| P−1 | (−43, −5.45, −14.4) | X 镜像 |
| B−2 | (−35, −11.65, 1) | |
| 00 | (−40.0125, −16.20, 38.06) | Y 旋转 −π/2 |
| M2 | (51.7, −5.85, −8.8) | |
| M1 | (47, −11.65, 6.25) | |
| M−1 | (55.4, −16.20, 10.25) | |

## 新楼层接入

唯一组合点为 [areas.ts](../src/v7/areas.ts)。按 [mall/register.ts](../src/v7/mall/register.ts) 的形式从 `src/v7/main/register.ts` 导出 `WingModule`。注册文件只导入入口数据和类型。将 `main:standIns` 替换为 `main`，保留商场注册。分批交付时可在组合点用显式对象展开保留尚未移交的替身，禁止向同一注册表重复注册楼层或机位名。

```ts
import type { WingModule } from '../shared/contract'
export const main: WingModule = {
  floors: {
    'B−2': () => import('./garage'), // export async function create(ctx: Services): Promise<Area>
    L0: () => import('./office'),
  },
  entries: {
    ramp: { pose: { floor: 'B−2', x: 20.67, y: 0, z: 11.2, yaw: -Math.PI/2, pitch: 0 }, flags: {power: 1} },
    night: { pose: { floor: 'L0', x: 16.27, y: 0, z: -6.9, yaw: -Math.PI/2, pitch: 0 }, flags: {night: 1, shadow: 2} },
  },
  views: {},
}
```

- 每层只注册一次。先用动态 import 加载，`create` 返回尚未挂接的 `root`。注册表统一定位、挂接、去重、处理失效加载和卸载。共用 WebGLRenderer、Scene、相机、噪声场和离屏目标。公共层决定什么时候开始或结束一帧。
- `entered` / `leave` 标记脚底所属区域切换。激活区 `update` 消费输入、推进实体与剧情。可见区 `render` 只做需要的探针、材质参数或粒子更新。背景预取不推进剧情。图形恢复走 `restore` 重传资源。卸载先摘树再 `dispose`，释放几何、材质、区域贴图、反射目标和事件订阅，不销毁共享资源。
- [Journey](../src/v7/shared/journey.ts) 在接缝前请求邻层。M1 对 J 用 29 m，对其他连接用 18 m，邻层反向用 24 m，竖直距离乘二。长视线通过 `sightline` 扩展。离开预取范围 0.15 秒后隐藏，6 秒后卸载。门槛未就绪时停在原侧，穿越成功后用同一世界脚点换算坐标。接入其余主楼连接时扩展 `passages`、`seams` 和 `walkTo`，用实测落点验证双向步行。切勿复用 J 的供电判定。
- [space.ts](../src/v7/shared/space.ts) 定义 `Block` 和 `Support`。脚底高度为 `y + dx*(x-x0) + dz*(z-z0)`。井口切实留空，楼梯渲染踏步、通行用坡面。玩家半径 0.31 m，站高 1.75 m，最大踏步 0.22 m。玻璃阻挡行走且可透视。动态门要同时更新物理、可见性和导航。藏身动作只能在成立的入口执行。
- `ambient` 提供当前房间、地表、混响、机械声和外部声权重。`emit` 上报局部位置的短音效。房间划分按脚底，声像按耳位，穿墙和跨层分别衰减。摄像机的测光、自动对焦和 CCD 历史由公共层持有，步行穿越 J 保留历史，异门切镜重新测光。
- 交互通过 `action` 注册可执行动作，持续演出在 `update` 推进。阶段事件可复用 [Timeline](../src/v7/shared/timeline.ts)。通过 `locked` 和 `canSave` 限制玩家自由移动和中途存档。共用 `Save.version=1`，共享事实放 `flags`，本地进度放 `areas.main` / `areas.mall`，地点记录用 `visited`。普通入口使用 `pool03.v7.slot1`，游玩中约每 12 秒或暂停时尝试保存。临时开门、躲藏插值、追逐目标和渲染资源不持久化。读档时会校验格式、支撑面和碰撞，拒绝无法站立的旧位置。
- 商场静态工序由 `src/v7/mall/geometry.ts` 统一排序，离线烘焙与运行时共享 Joinery 图表及灯位。动态件另用 `dynamic=true`，不得改变静态图表顺序。美术变化后重烘本区并验证，无须烘主楼。全局画质/曝光/输出画幅由公共层负责，区域只输出线性辐射度。

## 跨区契约

| ID | 方向 | 条件与落点 |
| --- | --- | --- |
| J | B−2 ramp ↔ M1 phone | 世界 (−9.20, −11.65, 12.20) 至 (6.05, −11.65, 12.20)，15.25 m，净轴宽 2.20 m。两侧门洞 2.40 m。白盒在 bay→ramp 检查 power，商场回程也查 power。替身只模拟送电后的卸货侧 |
| dispatch | L0 ghost → M−1 sorting | 单向异门，进入 ghost 已获 night。在背门操作后传至分拣间，不能原路返回 |
| redial | M1 phone → L0 desk | 单向异门，night、call 均成立且未送电，按 041 回登记处。来电必须等 film 第三铃，临时开门期间不可接听 |

J 跨越时保留实际世界脚点、朝向和镜头，不在门中心传送。连接段由 M1 负责到 ramp 门槛，主楼从门槛往西负责，切勿双封墙。异常事件通过 `rift` 提交，目标层 `arrive(room)` 提供落脚位，不能插进普通门图。M−1 返回要先取得 repair。K 走喷泉厅扶梯和步桥，L 走东梯，M 走电话厅西梯，N 走百货双扶梯。上层 K 门与下层内街门分开。

### 共用存档字段

两区始终使用同一个 `ctx.save`。缺省值视为 0。剧情推进时原地修改字段，已经载入的另一层可能仍持有 `flags` 或 `areas.mall` 的引用。商店线索、各次追逐结果和步桥演示在 `areas.mall` 内，主楼不需要读取它们。

| `flags` | 写入方和时机 | 另一侧如何使用 |
| --- | --- | --- |
| `power` | 主楼 B−2 录像回路接通时置 1 | 允许从电话厅沿 J 返回，关闭异常回拨。地下广播的两路电源不会写入它 |
| `night`、`shadow` | 主楼跟随湿脚印进入 ghost 后分别置 1 和 2 | 夜班背门和回拨查询 night。shadow 的其余变化归主楼 |
| `repair` | M−1 寄存窗取单完成时置 1 | 允许 M、N 返回。回拨后主楼保留维修单 |
| `view` | 经过 K 或从桥上看清压板演示后置 1 | 表示见过压板，保留后续限时通行机会 |
| `roller` | M1 货门有效时为 1，通过后为 2，错过或中断为 3 | 1 期间不接听或回拨。读档时将残留的 1 恢复为 3，允许重试 |
| `film`、`call` | M2 试映响起第三铃时置 film，M1 接听时置 call | 主楼可按 V7H 的 `record || paper || call` 判断是否获得核验线索 |

接入 L0 时，`room(p)` 在夜班门前必须返回 `ghost`。推门动作调用 `ctx.rift('dispatch')`。登记处实现 `arrive('desk')`，返回不与桌椅或墙面相交的 L0 局部脚点及世界朝向。异门切换会卸载前一区域，后续剧情只依赖存档。两端可参考 [主楼替身](../src/v7/stubs/index.ts) 与 [商场落点](../src/v7/mall/deck.ts)。接入主楼正式入口时，替换 [areas.ts](../src/v7/areas.ts) 当前的默认起点 `court`，保留 `?entry=court` 给商场验收。

## 合并验收

1. 运行 `npm run test:v7` 检查 TypeScript、白盒快照、接口契约、商场实走、追逐、邻层和正式光照清单。只测场景可分别运行 `npm run test:v7:walk` 与 `npm run test:v7:chase`。几何、照明、图表布局或邻层接口改动参见[烘焙说明](../bake/v7/mall/README.md)。
2. 运行 `npm run test:v7:browser` 构建离线包并逐项验证存读档、跨层、藏身和追逐、夜班完整链、机械动作、水面和橱窗。再运行 `npm run test:v7:windows` 测上下文恢复、低显存和多次换层。浏览器验收与性能测量串行运行。
3. 白盒 `retail-test.mjs`、`mall-test.mjs`、`vertical-check.mjs`、`progression-test.mjs` 约束设计，正式场景另测实际碰撞。合入主楼时保留 `ramp` 和 `night` 独立入口，用独立的主楼用例验证 bay → ramp 送电、主线出发点和 desk 后续。发布入口改动与本轮开发包分开。
