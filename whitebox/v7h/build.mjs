import { build } from 'esbuild'
import fs from 'node:fs';
import path from 'node:path'
const mods=path.resolve('../../node_modules')
const result=await build({entryPoints:['main.js'],tsconfigRaw:{},write:false,minify:true,bundle:true,format:'iife',target:'es2020',nodePaths:[mods]})
const licence=fs.readFileSync(mods+'/three/LICENSE','utf-8')
const html=fs.readFileSync('index.html','utf-8').replace('/*STUDY*/',()=>['chase.css','case.css','v7h.css'].map(file=>fs.readFileSync(file,'utf-8')).join('\n')).replace('/*APP*/',()=> '/*'+licence+'*/\n'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
fs.mkdirSync('./dist',{recursive:true})
fs.writeFileSync('./dist/POOL-03-V7H-Whitebox.html',html)
console.log(Math.round(Buffer.byteLength(html)/1024)+' KiB')
