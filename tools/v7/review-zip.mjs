// Local hand-off only. Select the indexed frames explicitly, so that
// discarded takes, diagnostics and unrelated V6 builds stay out of the zip.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync,writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { zipSync, strToU8 } from 'fflate'
import { verifyLicenses,verifyReview,verifyWindows } from './review.mjs'
import { checkMovieTiming } from './mall/check-movie-timing.mjs'
import { checkApproaches } from './mall/approaches.mjs'

process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
execFileSync(process.execPath,['tools/v7/review.mjs'],{stdio:'inherit'})
const files={}
const include=path=>{
  const bytes=readFileSync('dist/'+path)
  files[path]=[bytes,{level:/\.(jpg|mp4)$/.test(path)?0:6}]
  return bytes
}
const media=name=>include('v7-m2-review/'+name)
const game=include('POOL-03-V7-M2.html')
verifyLicenses(game,include('POOL-03-V7-LICENSES.txt'))
const {build,shots,film}=verifyReview(game,media,true)
checkMovieTiming(files['v7-m2-review/walkthrough.mp4'][0],film.duration)
const windows=process.argv.includes('--windows')?verifyWindows(media('windows.json'),build):null
const approaches=process.argv.includes('--approaches')?checkApproaches(media,build):null
const indexHash=createHash('sha256').update(media('index.html')).digest('hex')
files['README.txt']=strToU8([
  'POOL-03   /   潮汐广场 M1 + M2   /   V7 第二阶段',
  '',
  '请完整解压，在支持 WebGL 2 的 Edge 中打开 POOL-03-V7-M2.html。',
  '直接打开游戏或点击图集页顶的“进入商场”会使用普通存档。无存档时从喷泉大厅开始，假定主楼已送电。',
  'WASD 行走，Shift 快跑，鼠标环视，滚轮变焦，X 或 E 互动。',
  'F 机灯，M 静音，V 切换 DV、无滤镜、白模，Esc 暂停。',
  '普通入口在安全时自动保存。追逐、藏身、放映和翻看样片时暂不可存档。',
  '若提示已有其他窗口保存，请先确认最新进度，再从普通入口继续。请勿同时在两页游玩同一存档。',
  '部分场景有短暂闪灯和骤暗。',
  '',
  '打开 v7-m2-review/index.html 可查看 '+shots.length+' 组同机位对照及 '+film.duration+' 秒实机录像。',
  '方向键切换机位，1 到 4 切换画面。页面底部可直达二层 K 步桥、影厅、卸货道或夜班背门。',
  '点“路线回放”同步查看录像和二层脚点轨迹。下方八个时间点可以跳转，藏身点名称链接到对应实拍。',
  '“从这里行走”和底部联调入口不读写普通存档。部分演出机位仅供查看。影厅内朝向银幕按 X 或 E，片尾后可重放。',
  '在图集中选“选片台”，点击“从这里行走”。低头按 E 翻看样片，平视按 E 钻到台下。转头可选择从哪一边出去。',
  '夜班入口先按 W 前行约一米，再面对背门按 E。进入分拣间后，取得维修单才能经楼梯离开。',
  '主楼为跨区替身。地下保留可玩的通行白模，下一阶段将制作地下商场实景。图集和影片含剧情提示。',
  '白模不显示银幕演员，兼容模式精简反射。开发服务器和本地文件可能不共用存档。',
  '',
  ...(windows?['v7-m2-review/windows.json 包含同一离线版本的 '+windows.benchmarks.length+' 组 Windows 实测和设备恢复记录。','']:[]),
  ...(approaches?['接近楼梯或进入邻层视野的十条路线见 v7-m2-review/approaches-*.json。单独统计实际穿越。15 和 30 Hz 为模拟的刷新回调频率。',
    ...approaches.map(r=>r.mode+'　'+r.runs+' 次，最少提前 '+r.minLead+' ms，加载期间帧间隔 P95 为 '+r.loadingP95+' ms。'),'']:[]),
  'POOL-03-V7-M2.html SHA-256  '+build.sha256,
  'index.html SHA-256  '+indexHash,
  'route.html SHA-256  '+film.routeHash,
  'walkthrough.mp4 SHA-256  '+film.sha256,
  '取景记录与 JPEG 集合摘要（build.json 的 stills）  '+build.stills,
  'M1 烘焙签名  '+build.ground,
  'M2 烘焙签名  '+build.signature,
  '',
  '夜班走法提示（含解法）',
  '到西侧卸货口接通广播电源，按住 Shift 跑回分拣台接入试音带，再按一次 E 播送。操作设备时保持朝向约两秒。',
  '沿分拣间南侧跑向东侧寄存窗，避开铜板。等追兵压稳南扶梯前的铜板，听到窗锁卡住，按 E 抽取维修单。',
  '从 N 进入白浪百货，穿过东天井展厅，沿 L 上二层。',
  '进影厅朝银幕按 E，听过第三声铃，沿散场廊经 K 回到首层西门。按 E 接听，等约三秒再按 E 回拨 041。',
  '',
].join('\r\n'))
const name='dist/POOL-03-V7-M2-review.zip'
const archive=zipSync(files)
writeFileSync(name,archive)
console.log(name,Object.keys(files).length,'files,',(archive.length/1048576).toFixed(2),'MiB')
