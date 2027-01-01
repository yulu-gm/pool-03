// Local hand-off only. Select the indexed frames explicitly, so that
// discarded takes, diagnostics and unrelated V6 builds stay out of the zip.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync,writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { zipSync, strToU8 } from 'fflate'

process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
execFileSync(process.execPath,['tools/v7/review.mjs'],{stdio:'inherit'})
const files={}
const include=path=>{
  const bytes=readFileSync('dist/'+path)
  files[path]=[bytes,{level:/\.(jpg|mp4)$/.test(path)?0:6}]
  return bytes
}
const media=name=>include('v7-m1-review/'+name)
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const build=JSON.parse(media('build.json'))
assert.equal(hash(include('POOL-03-V7-M1.html')),build.sha256)
include('POOL-03-V7-LICENSES.txt')
media('index.html')
const frames=new Set()
for(const run of ['capture','gameplay','takes','devices','night','water']){
  for(const {file} of JSON.parse(media(run+'.json'))){
    assert.match(file,/^[a-zA-Z0-9-]+-(tape|clay|clean)\.jpg$/)
    assert(!frames.has(file))
    frames.add(file)
    media(file)
  }
}
const film=JSON.parse(media('walkthrough.json'))
assert.equal(film.build,build.sha256,'Run npm run film:v7 on this build')
assert.equal(hash(media('walkthrough.mp4')),film.sha256)
files['README.txt']=strToU8([
  'POOL-03   /   潮汐广场 M1   /   V7 第一阶段',
  '',
  '请完整解压，在支持 WebGL 2 的 Edge 中打开 POOL-03-V7-M1.html。',
  '点击进入。普通入口默认主楼已送电，有存档时继续上次进度。',
  'WASD 行走，Shift 快跑，鼠标环视，滚轮变焦，X 或 E 互动。',
  'F 机灯，M 静音，V 切换 DV、无滤镜、白模，Esc 暂停与存档。',
  '部分场景有短暂闪灯和骤暗。',
  '',
  '打开 v7-m1-review/index.html 可查看 '+frames.size/3+' 组同机位对照及 '+film.duration+' 秒实机录像。',
  '方向键切换机位，1 到 4 切换画面。页面底部有卸货道和夜班背门入口。',
  '机位、卸货道和夜班用于独立验收，不读写普通存档。',
  '主楼为跨区替身，二层和地下是通行白模。图集和影片含剧情提示。',
  '',
  '构建 SHA-256  '+build.sha256,
  '烘焙签名  '+build.signature,
  '',
].join('\r\n'))
const name='dist/POOL-03-V7-M1-review.zip'
const archive=zipSync(files)
writeFileSync(name,archive)
console.log(name,Object.keys(files).length,'files,',(archive.length/1048576).toFixed(2),'MiB')
