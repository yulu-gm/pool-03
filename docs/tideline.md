# 潮汐广场 · 放映日志

[从车库东门开始](https://pool-03.roomtone482.chatgpt.site/?scene=passage) · [到二楼看大厅](https://pool-03.roomtone482.chatgpt.site/?scene=galleria) · [回到项目首页](../README.md)

1994 年 7 月 18 日，潮汐广场停业。三号拷贝的片尾还留着一条场务指令。四年后，丹尼尔·默瑟在一张冲印样片上写下了同一句话的最后几个字。

## 走一遍

从停车层东墙的门进去，在公用电话旁转弯。走出西门后，先等远处的继电器合闸。东侧第一组灯亮起来时，喷泉附近还很暗。

| 位置 | 可以试的动作 |
|---|---|
| [喷泉大厅](https://pool-03.roomtone482.chatgpt.site/?scene=mall) | 绕到喷泉与扶梯之间。把镜头压低，看地砖上两条深浅不同的弧线。 |
| [滚轮巨人](https://pool-03.roomtone482.chatgpt.site/?scene=giant) | 从喷泉西侧看向西门。听到轮叉一响，黑影才转过来。沿着侧面绕到后方，能看见推把和褪色的红布条。 |
| [冲印店](https://pool-03.roomtone482.chatgpt.site/?scene=photo) | 走到柜台前，面向灯箱按 X。三张样片共用一个机位，留意画面里的栏杆。 |
| [唱片行](https://pool-03.roomtone482.chatgpt.site/?scene=records) | 绕过唱片架，到后墙前放下唱针。听完 B 面再上楼。 |
| [游艺厅](https://pool-03.roomtone482.chatgpt.site/?scene=arcade) | 从两台弹珠机中间看向门外，对面就是冲印店。 |
| [白浪百货](https://pool-03.roomtone482.chatgpt.site/?scene=department) | 绕过打折的衣架，去柜台看看收银机吐出的半截纸条。 |
| [美食庭院](https://pool-03.roomtone482.chatgpt.site/?scene=foodcourt) | 往西走到尽头。听见货梯门响时，先在栏杆边站一会儿。 |
| [潮汐影院](https://pool-03.roomtone482.chatgpt.site/?scene=cinema) | 面向票房正面的开关按 X，沿两侧过道进入影厅，走到座椅间。影片约 25 秒。 |
| [收场以后](https://pool-03.roomtone482.chatgpt.site/?scene=lastcall) | 这是独立的实机机位。点开后保持朝向，四五秒后按 F 开机灯。 |
| [应急照明](https://pool-03.roomtone482.chatgpt.site/?scene=blackout) | 机灯默认开启。按 F 关掉，看看天窗下能辨认出多少细节。 |

这些链接会重新打开游戏。连续调查时用楼梯往返。触屏操作可以点屏幕上的物件名称。字幕可在暂停菜单里调整。

<details>
<summary>试映之后的事（含剧透）</summary>

第三声铃让大厅断电。离开放映厅，从东梯下楼，走回西门。拆线四年的电话在响。走近一点，听一声金属撞击和随后的落水声。它们相隔 1.867 秒，与 05 总台接到的电话相同。

电话的触发和返场的物理过程分开计时。跑得快的人可能先到，轮子还在楼上。即使关闭实体，仍能完成试映、听见回拨。回到车库，商场复位。保存在本机的加卷照片不受影响。

</details>

## 柜台近景

[![041 号灯箱，巨人在三张样片上越来越近](proof-table.jpg)](https://pool-03.roomtone482.chatgpt.site/?scene=photo)

上图关闭了 DV 效果。点开图片进入冲印店，在灯箱前按 **X**，看巨人离脚架还有多远。灯箱右手边的取件联上还有一个日期。

## 如何构造商场

- **平面**　[plan.ts](../src/galleria/plan.ts) 设置一层与二层的墙、楼板边界、踏步和店面。大厅长 44 米、宽 26 米，二层比一层高 5.2 米。中庭有一座八角喷泉，两部停运的扶梯和一座带中间平台的东梯。商场与旧场馆共用一套人物控制。
- **橱窗**　[fronts.ts](../src/galleria/fronts.ts) 和 [returns.ts](../src/galleria/returns.ts) 生成玻璃、窗框、压条、卷帘、弧形橱窗与拆下灯箱后的墙面。[print.ts](../src/galleria/print.ts) 和 [posters.ts](../src/galleria/posters.ts) 在运行时绘制广告、电影海报、票据和招牌。铁网粗细按像素覆盖率计算，远看仍能透出橱窗里的陈列。
- **中庭**　[长椅与花池](../src/galleria/amenities.ts) 由装配件和多层植被组成。[天窗](../bake/galleria.metal) 透过分格玻璃投下带半影的日光，光线在地面和挑台之间反弹。应急回路单独计算，供电中断时仍能在墙上找到出口。
- **店面**　[卷闸后的空铺](../src/galleria/shuttered.ts) 留有旧装修和封板。[百货部](../src/galleria/storelight.ts) 采用分区顶灯。[美食庭院](../src/galleria/snackbar.ts) 在柜台后摆了饮料机，弯背椅、托盘和桌沿都能走近看。
- **陈列**　[百货部](../src/galleria/wardrobe.ts) 给衬衫做了衣领、挂钩、袖管和价签。[唱片行](../src/galleria/retail.ts) 的木箱和陈列架共用 24 张原创封套。[游艺厅](../src/galleria/amusements.ts) 的两台弹珠机有独立的坡面、玻璃和计分灯箱。
- **扶梯**　[structure.ts](../src/galleria/structure.ts) 沿两端回转的导轨生成整条橡胶扶手。相邻两段共用截面，转弯时天窗的亮光不会从缝隙中漏出来。
- **灯光**　[烘焙程序](../bake/galleria.mjs) 用同一份建筑几何和灯位分别计算正常供电和应急照明，每套使用 640 个初始样本、七次漫反射。两路冷暖响应与备用光场合并为 4096 × 2701 的无损 WebP，约 1.70 MiB。[材质着色器](../src/galleria/shader.ts) 逐区混合两种照明。移动巨偶从两层共十四个高度、六个方向采样周围光线。
- **滚轮巨人**　[面具](../src/galleria/parade/face.ts) 以折面接出鼻梁和眼窝。[纸须](../src/galleria/parade/fringe.ts) 用一片片弯曲的纸条压出厚度。[两只手](../src/galleria/parade/arms.ts) 是弯曲的金属网，网眼里别着彩色纸花。它的眼睛固定不动，随着摄影机移动的是罩面反光。
- **轮架**　[脚轮](../src/galleria/parade/shroud.ts) 的转向轴与落地点错开 49 毫米。四个轮子的转角分别按各自走过的距离计算。加速、转弯和刹停时，[纸条和袍角](../src/galleria/parade/motion.ts) 有不同的回摆时间。身高约 4.4 米，内部骨架、车架尺寸与胸牌小字按游戏场景补全。
- **通行**　[路线](../src/galleria/route.ts) 和 [手臂间隙](../src/galleria/parade/clearance.ts) 分开计算。上楼穿过整排立柱时，两边的牵索各自保持一个长度。到货梯口才把手臂完全收拢。货梯会等到门关好再运行，出口有人挡住时会停住。
- **影像**　[film.ts](../src/galleria/film.ts) 用同一个三维场景拍摄三张样片和三组试映镜头。银幕以每秒 12 帧更新。镜头转开时，放映和返场仍然继续计时。游戏无需另行下载视频。
- **声音**　[sound.ts](../src/galleria/sound.ts) 将一条用 Sound 生成的推车拟音切成起步、转向、行进和刹停四段，再叠加车架共振。右前轮的接地点每跨过一条 30.5 厘米地砖的缝隙就发出轻响。胎面缺口的声音跟着实际轮子转动。货梯、唱针、收场铃和放映机声用 Web Audio 合成。跨楼板或隔着墙时，直达声会变小并失去高频。

## 重现与检查

已提交完整光照图集。常规开发使用 Node.js 24，浏览器检查使用本机 Chrome。先在仓库根目录执行 `npm ci`。

```sh
npm run check
npm run test:geometry
npm run test:routes
npm run build
npm run test:mall
npm run map
```

`test:mall` 依次检查货梯各阶段和实体净空、双声道方位与六次铃声、桌面与模拟触屏交互、普通和快走两种速度的连续调查。最后一项从 B1 出发，用同一角色走到放映厅再返回车库，分别覆盖三种实体设置。安装 Playwright WebKit 后可另跑 `node tools/mall-test.mjs --webkit`。

若改动模型、灯位或几何生成次序，在支持 Metal 硬件光线追踪的 Mac 上安装命令行开发工具和带 libwebp 的 FFmpeg，再执行下列命令。草稿和正式烘焙都会覆盖 `assets/tideline.webp`。

```sh
npm run bake:mall -- --inspect
npm run bake:mall -- --review
npm run bake:mall
npm run build
```
