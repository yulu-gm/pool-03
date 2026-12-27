import { gzipSync } from 'node:zlib'
import { gunzipSync } from 'fflate'
import { parseAst } from 'vite'
import { build } from 'esbuild'
import assert from 'node:assert/strict'

// Only pool the static parts of ordinary template literals, principally
// Three's GLSL library and our material shaders. Interpolations stay in the
// original JS program. No eval, dynamic import or network loader.
export async function packText(source) {
  const table = [],
    edits = []
  const key = '__poolText'
  assert(!source.includes(key))
  function visit(node) {
    if (!node || typeof node !== 'object' || node.type === 'TaggedTemplateExpression') return
    if (node.type === 'TemplateElement') {
      const { raw, cooked } = node.value
      if (raw.length < 72 || typeof cooked !== 'string') return
      assert.equal(source.slice(node.start, node.end), raw)
      edits.push({ start: node.start, end: node.end, i: table.push(cooked) - 1 })
      return
    }
    for (const child of Object.values(node)) visit(child)
  }
  visit(parseAst(source))
  const data = gzipSync(JSON.stringify(table), { level: 9 })
  assert.deepEqual(JSON.parse(new TextDecoder().decode(gunzipSync(data))), table)
  let start = 0
  const chunks = []
  for (const edit of edits.sort((a, b) => a.start - b.start)) {
    assert(edit.start >= start)
    chunks.push(source.slice(start, edit.start), '${' + key + '[' + edit.i + ']}')
    start = edit.end
  }
  chunks.push(source.slice(start))
  const load = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents:
        "import {gunzipSync} from 'fflate';" +
        key +
        "=JSON.parse(new TextDecoder().decode(gunzipSync(Uint8Array.from(atob('" +
        data.toString('base64') +
        "'),c=>c.charCodeAt(0)))))",
    },
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'iife',
    minify: true,
    legalComments: 'inline',
  })
  const result = '(()=>{let ' + key + ';' + load.outputFiles[0].text + chunks.join('') + '})();'
  assert(result.length < source.length, 'Template packing must save space')
  return result
}
