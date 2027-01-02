import {build} from 'esbuild'
export async function modules(contents,plugins=[]) {
  const {outputFiles}=await build({plugins,stdin:{contents,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false,loader:{'.webp':'empty','.mp3':'empty'}})
  return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
}
