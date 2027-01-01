import { Joinery, k, type V, plus, sub, scale, unit, cross, TAU } from '../../../galleria/kit.ts'

export const both = [-1,1]
export const alloy = 0x908975, enamel = 0x345652, bronze = 0x937546, coal = 0x2a2926
export const bone = 0xdbcdb1, ivory = 0xe9e1cd, ink = 0x191a19

// Rolled cable following a centreline. Parallel transport avoids a twist
// or a seam where a hanging loop becomes vertical.
export function cable(g: Joinery, path: V[], r: number, colour: number, kind: number, sides = 7) {
  let right: V = [1,0,0]
  let prev: V[] = [], normals: V[] = []
  for (let j = 0; j < path.length; j++) {
    const p = path[j]
    const axis = unit(sub(path[Math.min(path.length-1,j+1)],path[Math.max(0,j-1)]))
    let up = unit(cross(axis,right))
    if (!up.some(Boolean)) up = unit(cross(axis,[0,0,1]))
    right = unit(cross(up,axis))
    const row: V[] = [], n: V[] = []
    for (let i=0;i<sides;i++) {
      const a = TAU*i/sides
      n.push(plus(scale(right,Math.cos(a)),scale(up,Math.sin(a))))
      row.push(plus(p,scale(n[i],r)))
    }
    if (j) for (let i=0;i<sides;i++) {
      const q = (i+1)%sides
      g.panel(prev[i],prev[q],row[q],row[i],colour,kind,[normals[i],normals[q],n[q],n[i]])
    }
    prev = row
    normals = n
  }
}

export function rivet(g:Joinery, x:number,y:number,z:number,r=.008, col=alloy) {
  g.rod([x,y,z-.001],[x,y,z+r*.42],r,col,k.steel,8,r*.89,true)
  g.front(x,y,z+r*.43,r*1.28,r*.23,ink,k.rubber)
}

// Horizontal rounded rectangle, counterclockwise as seen from above.
export function rounded(g: Joinery, x: number,y:number,z:number,w:number,h:number,d:number,
    r:number,col:number,mat:number,bevel=.003) {
  const outer = (inset:number,dy:number):V[]=>{
    const ring: V[]=[]
    for(let j=0;j<4;j++){
      const cx=(j<2?1:-1)*(w/2-r), cz=(j===0||j===3?1:-1)*(d/2-r)
      for(let i=0;i<=3;i++){
        const a=(j+i/3)*Math.PI/2
        ring.push([x+cx+(r-inset)*Math.sin(a),y+dy,z+cz+(r-inset)*Math.cos(a)])
      }
    }
    return ring
  }
  const rings=[outer(bevel,-h/2),outer(0,-h/2+bevel),outer(0,h/2-bevel),outer(bevel,h/2)]
  for (let i=0;i<16;i++) {
    const j=(i+1)%16
    for (let a=1;a<4;a++) g.panel(rings[a-1][i],rings[a-1][j],rings[a][j],rings[a][i],col,mat)
    if (i%4===3) continue
    const quarter=Math.floor(i/4)
    const cx=x+(quarter<2?1:-1)*(w/2-r), cz=z+(quarter===0||quarter===3?1:-1)*(d/2-r)
    g.panel([cx,y-h/2,cz],rings[0][j],rings[0][j],rings[0][i],col,mat)
    g.panel([cx,y+h/2,cz],rings[3][i],rings[3][i],rings[3][j],col,mat)
  }
  // Keep the entire working face in a single continuous planar chart.
  const left=x-w/2, right=x+w/2, back=z-d/2, front=z+d/2
  for(const sign of both){
    const yFace=y+sign*h/2
    g.flat(left+r,right-r,back+bevel,front-bevel,yFace,col,mat,sign<0)
    g.flat(left+bevel,left+r,back+r,front-r,yFace,col,mat,sign<0)
    g.flat(right-r,right-bevel,back+r,front-r,yFace,col,mat,sign<0)
  }
}
