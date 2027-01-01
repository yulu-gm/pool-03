# 03 号池 · V7H 三维白盒

[下载离线地图](https://github.com/yulu-gm/pool-03/releases/download/v7h-whitebox/POOL-03-V7H-Whitebox.html) · [查看本次预发行](https://github.com/yulu-gm/pool-03/releases/tag/v7h-whitebox) · [返回正式游戏](../../README.md)

下载 HTML，用支持 WebGL 2 的桌面浏览器打开。地图自带 Three.js，不需要联网。拖动旋转，右键平移，滚轮缩放。可切换俯视、放置 1.75 米的人形或合看三层。页面含剧情剧透、短暂闪灯和可选声音。

这是供关卡评审使用的独立原型。全馆有 9 层、87 个空间和 12 处跨层连接。正式游戏的地图和进度保持原样。

![三层商场、穿店路线、影厅满座与地下追逐](preview.jpg)

## 从商场开始

| 楼层 | 空间 | 常开独立回环 | 藏点 | 试走路线 |
| --- | ---: | ---: | ---: | --- |
| M1 首层 | 20 | 11 | 4 | 从冲印店穿过送货后巷，经过唱片行回到内街。关闸后仍能回西门。 |
| M2 二层 | 12 | 6 | 4 | 从扶梯沿公共廊到东梯，或走检票暗廊进入 96 座影厅，从另一侧散场。 |
| M−1 地下 | 13 | 7 | 7 | 给维修铺送电、在旧机回收区倒带、广播引走巨轮，再回寄存窗取单。 |

三层楼板合计约 7,870 平方米，含步桥、扣除主要楼梯开洞，未扣家具。回环按同层常开通道的独立循环计数。首层货门两侧的同一组测点，门开直达 9 米，门关最短绕行约 59 米。

- **三层合看**可调层距、纵剖面。点楼梯编号检查入口、落点与中途净空。
- **追逐预演**可停在双方最近的一刻。用「选路」增删途经点，在「藏身点」检查柜门或桌下两个方向的进出。
- **地下商街 → 进入地下任务追逐**可切换线路。任务计时和追兵使用简化代理，地下巨轮收臂缩至约 2 米，首层白盒使用约 3.48 米模型。正式模型需另验转弯和净空。
- **二层影院 → 影厅特写**可试满座和 4∶3 遮幅。坐姿眼高按 1.15 米，视线测试使用统一体形的模型。
- **主线**从办公室开始，验证东梯下楼后赶上货门和错过货门的两种走法。直接看局部也可以在文件地址末尾添加 `#cinema`、`#basement`、`#market`、`#case` 或 `#building`。

## 从源码复现

在仓库根目录安装锁定依赖，建议使用 Node.js 22 或 24。以下命令在地图目录生成单文件，不修改正式版构建物。

```sh
npm ci
cd whitebox/v7h
node build.mjs
```

产物为 `whitebox/v7h/dist/POOL-03-V7H-Whitebox.html`。在该目录内按改动范围执行验证。

```sh
node vertical-check.mjs && node lift-check.mjs
node mall-test.mjs && node retail-test.mjs && node cinema-h-test.mjs
node hide-check.mjs && node mission-test.mjs
node threshold-check.mjs && node progression-test.mjs
```

安装桌面版 Chrome 后，可继续用 `node mall-ui.mjs`、`node cross-ui.mjs`、`node case-ui.mjs` 和 `node verify.mjs` 验证交互。`node preview.mjs` 会从本地 HTML 截取六个视角，在 `dist/` 生成拼图。

## 继续开发

`layout.json` 是起始布局。`revision.js` 组合楼层，`model.js` 生成米制房间与开口，`assembly.js` 负责合楼坐标。测量时使用层距参数 0。首层看 `retail.js`，二层看 `upperMall.js`，地下看 `market.js` 和 `secondHand.js`。门洞变更需同步检查 `circuits.js`、`shelters.js`、`mallRoutes.js`、`pursuit.js` 以及 `caseflow.js`。房间图可达和带家具的实际走位分别验证。
