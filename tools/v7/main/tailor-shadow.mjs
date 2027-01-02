// Simplification is a build step. Only indices into the existing animated
// coat ship to WebGL. Never collapse an edge across two different joints.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptSimplifier} from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import {modules} from '../import.mjs'
const {reflectedOperator,left,right}=await modules(`
 export {reflectedOperator} from './src/v7/main/operator'
 export {left,right} from './src/v7/main/operator/tailor'`)
await MeshoptSimplifier.ready
const g=reflectedOperator(false).coat.geometry
const c=g.attributes.coating,s=g.index.array
const faces=Array.from({length:13},()=>[])
for(let i=0;i<s.length;i+=3){
 const joint=c.getX(s[i])%16
 if(c.getX(s[i])>=240)continue
 assert.equal(c.getX(s[i+1])%16,joint)
 assert.equal(c.getX(s[i+2])%16,joint)
 faces[joint].push(s[i],s[i+1],s[i+2])
}
const path='src/v7/main/operator/silhouette.json'
function simplify(tolerance,flags){
 const result=[],parts=[]
 let worst=0
 for(let joint=0;joint<faces.length;joint++){
   const p=g.attributes.position.array.slice(),foot=joint===left+4||joint===right+4
   // The longitudinal coordinate of the torso and the limbs runs in
   // joint lengths. Reduce in metres before mapping to the original UVs.
   const scale=joint===0?.49:joint<3||foot?1:joint%5===3?.31:joint%5===4?.266:.44
   for(let i=1;i<p.length;i+=3)p[i]*=scale
   const [indices,error]=MeshoptSimplifier.simplify(Uint32Array.from(faces[joint]),p,3,48,
     tolerance*(foot?.65:joint===2?1.42:1),['Prune','Sparse','ErrorAbsolute','Permissive',...flags])
   worst=Math.max(worst,error)
   result.push(...indices);parts.push(indices.length/3)
 }
 console.log(tolerance,flags.join(' '),Math.round(worst*10000)/10000,parts.join(' '),'total',result.length/3)
 return result
}
if(process.argv.includes('--samples')){
 for(const t of [.002,.003,.004,.005,.006,.007,.008,.009,.011,.014,.017]){
   simplify(t,[])
 }
}else{
 const result=simplify(.011,[])
 assert(result.length>=1000&&result.length<=8500)
 if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(result)+'\n')
 assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),result,'Outdated. Run node tools/v7/main/tailor-shadow.mjs --write')
}
