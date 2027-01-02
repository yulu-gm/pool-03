// Sequential by design: a simultaneous browser or bake can invalidate
// scheduling measurements. Each test runs in a fresh process on macOS and
// Windows. Inspect the individual logs even if a later group fails.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,writeFileSync,createWriteStream,existsSync,statSync,renameSync} from 'node:fs'
import {finished} from 'node:stream/promises'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const test=(...args)=>args.map(v=>{
  const [name,...params]=v.split(' ')
  return 'main/'+name+'-test'+(params.length?' '+params.join(' '):'')
})
const groups={
  whitebox:['vertical-check','lift-check','mall-test','retail-test','cinema-h-test','hide-check','mission-test','threshold-check','progression-test','blackout-check','chase-check'],
  logic:['main/tailor-shadow','survey','interfaces','contract','stage-test','structure-test','story','craft-test','print-layout-test','frames-test',
    'main/motion','main/clearance','main/stair-sun-test','main/stair-detail-test --camera-list','main/west-contract','main/records-test --poses','main/breakroom-contract','main/breakroom-test --poses',...test('shifts','lobby','littoral','backup','lane-bed','incidence','wing','shelter-detail','recording','hall','quay','abyss','pressure','post-room','decal-frame','reception','cab-drive','high-board','porter-macro','index-window','gate','hotel-entry','shaft','threshold','bridge','door-light','linen','pools','dry-lane','ladder','trail','pool-craft','pool-edge','plant','tv-store','terminal-clock','moon','shore','refraction','hotel','banquet','courtyard','north','claims','north-room','porter','stride','occupation','probe','aperture','water-sight --dense','evidence','reach','call','joinery','garage','maintenance','pool-sun','transport')],
  walk:['smoke','pilot','pilot --wait','incidents --no-images',...test('choices --compare','reach --play','clue --images','storage','portal-pause --images','portal-pause --images --low','backup --play --images','backup --play --images --touch','controls','foley','recording --play','audio --all','detours --current')],
  office:test('night-step','night-step --win --low','office-repair','worktop --images','worktop --win --low','diffuser --play --images','diffuser --play --win --low','east-light --images','east-light --win --low','shifts --images','shifts --play --win --low','partition --images','partition --win --low','lobby --play --loss --images --meter --cull lobbyA entryA bellA mountA rightA sillA ductA crossE foldedE pilotE relayE tapeE signE filesE','lobby --play --win --low --cull --loss','shelter-detail --play --images --loss linenLocker-shutter linenLocker-pass linenLocker-handle linenLocker-search meetingLocker-hinge meetingLocker-rack meetingLocker-shutter registryDesk-pass registryDesk-under typingDesk-rail typingDesk-near typingDesk-repair','shelter-detail --play --win --low --loss','hall --play --images --loss --sight east return axle checkIn midpoint midpointOpen trail trailOff lensDark lensOpen plug','hall --play --win --low --sight --loss','reception --play --images --loss startup enter press plunger line041 trayback brass cabinet capital','reception --play --win --low --loss','porter-macro --dense --images','porter-macro --play --win --low','gate --play --images --loss gate foldC insideC stackC scaleC betweenC pilotC pilotKey pilotOn downC upD pipeC','gate --play --low --win --loss pilotC pilotKey pilotOn','stride --play --images','stride --play --win --low','records --play --images','records --play --low','breakroom --play --profile','breakroom --play --low','nap --images','nap --low','west --play --images','west --play --low','west --profile --win','office-focus --images','office-focus --low','office-actions --images','office-actions --low','porter-shadow --images','porter-shadow --win','porter-shadow --win --low'),
  hotel:test('hotel-print --loss','hotel-print --low --loss','hotel-depth --doors --play --profile','hotel-depth --doors --play --low','garden','elevation --images','elevation --win --low','cab-light --play','cab-light --play --win --low','evening --play','evening --play --win --low','lantern --play --images','lantern --play --win --low','operator-fit --images','operator-fit --low','cab-drive --play --images --loss inspectionH serviceH lensH traceH pocketH callH keyH brakeH','cab-drive --play --loss --win --low','cab-audio','cab-audio --win --low','hotel-entry --play --images --loss wing key05 clerk lamp05 opened landing07 foot07 light07 aisle07','hotel-entry --play --win --low --loss','linen --play --images','linen --play --low','sconce-transport','sconce','sconce --low','sconce --win','glass','cart-attention --images','call --images','call --low --play','console --images','console --low','cab --images','cab --low'),
  stairs:test('passage-wear','passage-wear --win --low','j-sight --images','j-sight --win --low','landing-transfer --images','landing-transfer --win --low','door-light --images','door-light --play --low','stair-detail --optics --play --images --recovery treadA lampA poolFeed stackB archiveB switchbackC underC voidD deviceE repairedE hotelF reverseF','stair-detail --optics --play --low --recovery','stair-detail --optics --play --win'),
  locations:test('north-use --play','north-use --play --win --low','valve-detail --play','valve-detail --play --win --low','jacks --play --images','jacks --play --win --low','wing --play --cull --images --loss --meter --rounds=3 south end publicF acrossF roomF sillF openF stationF cableF tagF loadF brakeF turnF headF','wing --play --cull','wing --play --win --low --cull --loss','pressure --images --play','pressure --win --low --play','post-room --play --images --loss post folded slots back landing alert starter clamp cover','post-room --win --low --play --loss','high-board --play --images --loss --sun --cull returnB01 penumbra01 flooded01 arch08 stairCam eyelet steps01 return01 drain01','high-board --play --win --low --sun --cull','moonlight --play','moonlight --play --low','terminal-clock --play --loss --images wait00 queue00 second32 arrival00 elbow00 cage00','terminal-clock --play --low','bridge --images','bridge --play --low','dry-lane --images --play --loss lane arch02 sealed25 open25 through25 coil25 scale02 nozzle02 weir25','dry-lane --play --low','ladder --images','ladder --play --low','trail --images','trail --play --low','pool-edge --images','pool-edge --play --low','pool-edge --play --win','slab','slab --win --low','air --walk','air --win --low --walk','garage --images','garage --play --win','garage --play --low','north-light --play --images','north-light --play --low --win','north-detail','north-room --play --images','seminar --play --restore --images --loss','seminar --play --restore --win --low --loss','claims --play --images --loss','claims --play --low','playback --images','tv-store --play --images','tv-store --play --low','maintenance --images','maintenance --low --images','evidence --images','evidence --play --low','evidence --play --win','reach --play --low'),
  waters:test('water-entry --play --profile --loss','water-entry --win --play --profile --loss','water-entry --win --low --play --loss','pool-finish --play --cull','pool-finish --play --cull --win --low','changing --play','changing --play --win --low','littoral --images --play --loss --sight apron00 nose00 joint00 lowerDrain00 lens00 turn00 guard00 seaRail00','littoral --play --loss --sight --win --low','lane-bed --images','lane-bed --play --win --low','abyss --images --play --cull --loss --measure abyss entry08 line08 stone08 staff08 deep08 card08 rift gsign beam08 sill08','abyss --win --low --cull --play --loss','quay --images --sight --play --loss offshore deck00 pilot00 beam00 piling00 gate00','quay --win --low --sight --play --loss'),
  shadow:test('practical --all','practical --win --low','foot-shadow --images','foot-shadow --full','foot-shadow --low','practical-motion','practical-motion --win --low --one east','shadow-threshold'),
  lighting:test('shore-light --play','shore-light --win --low --play','collector --play --loss','collector --play --win --low --loss','lunar --play','lunar --play --win --low','entry','entry --low','incidence --play --images','incidence --play --low','incidence --play --win','pool-return --images','pool-return --low','refraction --images','refraction --play --low','refraction --play --win','daylight --images','daylight --low','terrazzo --images','terrazzo --low','shore --images','shore --play --low','shore --play --win','operator --images --all','operator --low','sheet','highlight','highlight --low'),
  sight:test('sight --pan','sight --pan --low','sight --pan --win','sight --pan --tilt --low','sight --pan --tilt --win','sight --pan --unbatch --win --shots H+2 P−1',
    'sight --stairs --pan','sight --stairs --pan --low','sight --stairs --pan --win','sight --stairs --pan --tilt --win'),
  streaming:['offline-test','main/bleed-test',...test('turnback --win --loss','turnback --win --low --loss'),...['win','low','serial'].map(mode=>'main/landing-budget-test --case='+mode+' --rounds=3 --loss')],
  performance:['driver-test','driver-test --restore','stability']
}
const args=process.argv.slice(2)
const selected=args.includes('all')?Object.keys(groups):args
if(!selected.length||selected.some(name=>!Object.hasOwn(groups,name)))throw Error('Select a group: '+[...Object.keys(groups),'all'].join(', '))
const file='dist/POOL-03-V7.html'
if(selected.some(s=>!['whitebox','logic'].includes(s))&&!existsSync(file))throw Error('Build the offline game first with npm run build:v7')
const out='checks/v7/verification'
mkdirSync(out,{recursive:true})
let failures=0
for(const group of selected){
  const tests=[],summary={group,started:new Date().toISOString(),tests}
  if(!['whitebox','logic'].includes(group)){
    summary.sha256=createHash('sha256').update(readFileSync(file)).digest('hex')
    summary.bytes=statSync(file).size
  }
  for(const line of groups[group]){
    const [name,...flags]=line.split(' ')
    const label=group+'-'+line.replace(/[^a-zA-Z0-9]+/g,'-')
    // Lists of named camera positions can exceed a filesystem component
    // and legacy Windows path limits. Keep the full invocation in JSON.
    const leaf=label.length<=88?label:label.slice(0,72)+'-'+createHash('sha256').update(line).digest('hex').slice(0,12)
    const file=out+'/'+leaf+'.log'
    const source=group==='whitebox'?name+'.mjs':'tools/v7/'+name+'.mjs'
    const start=performance.now()
    async function execute(){
      const log=createWriteStream(file)
      await once(log,'open')
      const child=spawn(process.execPath,[source,...flags],{
        shell:false,stdio:['ignore','pipe','pipe'],cwd:group==='whitebox'?'whitebox/v7h':'.'
      })
      let tail=''
      for(const stream of [child.stdout,child.stderr]){
        stream.setEncoding('utf8')
        stream.on('data',s=>{log.write(s);tail=(tail+s).slice(-1600)})
      }
      const [status,signal]=await new Promise((done,fail)=>{child.on('error',fail);child.on('close',(...v)=>done(v))})
      log.end()
      await finished(log)
      return {status,signal,tail}
    }
    let {status,signal,tail}=await execute()
    let launchFailure
    // An OS-level Chrome launch can time out before a single frame is
    // available. Only repeat this specific precondition once. Preserve
    // the first log. Never repeat a page timeout or an assertion failure.
    if(status===1&&!signal&&/^browserType\.launch: Timeout 180000ms exceeded\.$/m.test(tail)&&
        !/AssertionError/.test(tail)){
      launchFailure=file+'.launch'
      renameSync(file,launchFailure)
      console.warn('Chrome launch timed out',group,line,launchFailure)
      const other=await execute()
      status=other.status;signal=other.signal;tail=other.tail
    }
    const seconds=Number(((performance.now()-start)/1000).toFixed(2))
    tests.push({line,status,signal,seconds,file,launchFailure})
    console.log(status===0?'PASS':'FAIL',group,line,seconds+'s')
    if(status!==0){failures++;console.error(tail)}
    writeFileSync(out+'/'+group+'.json',JSON.stringify(summary,null,2))
  }
}
if(failures)process.exitCode=1
