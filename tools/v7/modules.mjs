import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
export async function modules(source) {
  const result = await build({
    stdin: { contents: source, resolveDir: fileURLToPath(new URL('../../', import.meta.url)), loader:'ts' },
    bundle:true, format:'esm', platform:'node', target:'node22', write:false
  })
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
}
