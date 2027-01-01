import type { Block, Survey, Support } from '../shared/space.ts'
import { Ground } from '../shared/body.ts'
import { navigation } from '../shared/navigation.ts'
import { hides } from './plan.ts'
import { doorSolids } from './concourse/cargo.ts'
import { lockerSolids } from './concourse/hides.ts'

export function staticSurvey() {
  const blocks: Block[] = [], supports: Support[] = []
  const survey: Survey = { block:b=>blocks.push(b), support:s=>supports.push(s) }
  return { blocks, supports, survey }
}

export function mechanism(slide=0, opened='', amount=0) {
  const solids: Block[] = []
  doorSolids(solids,slide)
  for (const h of hides) if (h.kind==='locker') lockerSolids(solids,h,opened===h.id?amount:0)
  return solids
}
export function site(data: ReturnType<typeof staticSurvey>) {
  const dynamic = mechanism()
  const ground = new Ground({...data,dynamic})
  const nav = navigation(ground,{x0:-41,x1:41,z0:-40.1,z1:20})
  let lastSlide=0, lastCabinet='', lastAngle=0
  function set(slide:number,cabinet='',angle=0) {
    if (slide===lastSlide && cabinet===lastCabinet && angle===lastAngle) return
    dynamic.splice(0,dynamic.length,...mechanism(slide,cabinet,angle))
    lastSlide=slide
    lastCabinet=cabinet
    lastAngle=angle
  }
  return { ...data, dynamic, ground, nav, set }
}
