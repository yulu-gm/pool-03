// A failed decode can be a cacheable HTTP 200. Never ask the browser for
// that same broken response again. Inline/offline assets never reach here.
export async function freshAsset(source: string, attempt: number, delay: number) {
  const url = new URL(source, document.baseURI)
  url.searchParams.set('retry', String(attempt))
  await new Promise<void>((resolve) => window.setTimeout(resolve, delay))
  return url.href
}
