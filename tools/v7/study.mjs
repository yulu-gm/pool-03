import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
import {embed} from './embed.mjs'
const js=await build({entryPoints:['tools/v7/main/study.ts'],platform:'browser',format:'iife',target:'es2022',bundle:true,write:false,loader:{'.webp':'dataurl','.mp3':'dataurl'}})
mkdirSync('checks/v7',{recursive:true})
writeFileSync('checks/v7/study.html','<!DOCTYPE html><meta charset="utf-8"><style>*{margin:0;background:#000}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>'+embed(['office','flights'])+'<script>'+js.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')+'</script>')
