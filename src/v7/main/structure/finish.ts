import type { Finish, Kit, Surface } from '../../shared/kit'
import { graphic } from '../../../print'

export const sides = [-1, 1] as const
export const pi = Math.PI
export const ink = (mat: Finish, color: number, rough?: number): Surface => ({mat, color, rough})
// Narrow trims and fasteners use the irradiance at the mounting surface.
// Avoid baking a full chart per 3 mm folded edge.
export const trim = (mat: Finish, color: number, rough?: number): Surface =>
  ({mat, color, rough, density: 0, shadow: false})
export const ochre = ink('wallpaper', 0xd2bc84)
export const pile = ink('carpet', 0x928069)
export const lino = ink('tile', 0xbeb79e)
export const mineral = ink('ceiling', 0xd4d0bf)
export const cove = trim('rubber', 0x413527, .65)
export const reveal = trim('enamel', 0x55493b)
export const bronze = trim('enamel', 0x71614d, .39)
export const nickel = trim('steel', 0x9e9c92, .34)
export const putty = trim('enamel', 0xbcb8a7, .51)
export const bright = trim('steel', 0xc7c7be, .27)
export const recess = trim('rubber', 0x27231e)
export const bronzeRail = trim('wood', 0x815534, .39)
export const escapeRed = trim('enamel', 0x81382e, .42)

const palette = ['#37392f', '#e6debf', '#bfa374']
const urgent = ['#77362a', '#f7e9cd', '#d9b48b']
// Sized for the shared print atlas. Every legend has a single key; the
// close-up frame, screws, edge paint and suspension are separate geometry.
export function plate(
  b: Kit, x: number, y: number, z: number, w: number, h: number, label: string,
  sub = '', mark = '', red = false, density = 345,
) {
  const W = Math.max(112, Math.min(420, Math.round(w*density)))
  const H = Math.max(32, Math.round(W*h/w))
  const art = graphic('v7-sign-'+[label,sub,mark,red,W,H].join('/'), W, H, (ctx,W,H)=>{
    const [base,print,line] = red ? urgent : palette
    ctx.fillStyle=base
    ctx.fillRect(0,0,W,H)
    const start=mark?Math.floor(H*1.02):0
    ctx.fillStyle=print
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    if(mark){
      ctx.fillStyle=line
      ctx.fillRect(0,0,start,H)
      ctx.fillStyle=base
      ctx.font='bold '+Math.round(H*.74)+'px Helvetica, Arial, sans-serif'
      ctx.fillText(mark,start/2,H*.54,start*.76)
    }
    const X=(W+start)/2, max=W-start-10
    ctx.fillStyle=print
    ctx.font='bold '+Math.floor(H*(sub?.45:.58))+'px Helvetica, Arial, sans-serif'
    ctx.fillText(label,X,H*(sub?.37:.54),max)
    if(sub){
      ctx.fillStyle=line
      ctx.font='bold '+Math.floor(H*.206)+'px Helvetica, Arial, sans-serif'
      ctx.fillText(sub,X,H*.78,max)
    }
    ctx.strokeStyle='#f6eece48'
    ctx.lineWidth=.8
    ctx.strokeRect(1,1,W-2,H-2)
  })
  b.box(x,y,z+.009,w,h,.018,red?escapeRed:reveal)
  b.print(x,y,z+.0193,w-.007,h-.007,art)
}

