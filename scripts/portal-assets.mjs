// Only actual Vite outputs. A wildcard /assets/* could also cache index.html
// when Netlify's SPA fallback handles an old chunk URL after a deploy.
const versioned = /^assets\/[\w.-]+-[\w-]{8}\.(?:js|css|webp|png|jpe?g|svg|woff2?)$/

export function assetHeaders(bundle) {
  return Object.keys(bundle).filter(file => versioned.test(file)).sort()
    .map(file => '/' + file + '\n  Cache-Control: public, max-age=31536000, immutable\n').join('')
}

// Hint only the two public route modules and their static dependencies. No
// import() here: the browser may fetch code but cannot run it before approval.
export function shopHints(bundle) {
  const files = new Set()
  function visit(chunk) {
    if (chunk?.type !== 'chunk' || chunk.isEntry || files.has(chunk.fileName)) return
    files.add(chunk.fileName)
    for (const css of chunk.viteMetadata?.importedCss || []) files.add(css)
    for (const name of chunk.imports) visit(bundle[name])
  }
  for (const chunk of Object.values(bundle)) {
    if (/\/src\/customer\/(Storefront|HomePage)\.jsx$/.test(chunk.facadeModuleId)) visit(chunk)
  }
  return [...files].filter(file => versioned.test(file)).map(file => '/' + file)
}

export function portalAssets({ preconnect = false } = {}) {
  return {
    name: 'portal-assets',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        this.emitFile({ type: 'asset', fileName: '_headers', source: assetHeaders(bundle) })
      },
    },
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle }) {
        const paths = shopHints(bundle)
        if (!paths.length) return
        // Match Auth's anonymous fetch and Firestore's credentialed WebChannel.
        // Only warm connections. No account, token or document requests here.
        const hints = preconnect ? [
          { tag: 'link', injectTo: 'head-prepend', attrs: { rel: 'preconnect', href: 'https://identitytoolkit.googleapis.com', crossorigin: 'anonymous' } },
          { tag: 'link', injectTo: 'head-prepend', attrs: { rel: 'preconnect', href: 'https://firestore.googleapis.com' } },
        ] : []
        return [...hints, { tag: 'script', injectTo: 'head', children: `
          if (location.pathname === '/shop' || location.pathname === '/shop/') {
            for (const href of ${JSON.stringify(paths)}) {
              const link = document.createElement('link')
              if (href.endsWith('.css')) {
                link.rel = 'preload'
                link.as = 'style'
              } else {
                link.rel = 'modulepreload'
              }
              link.crossOrigin = ''
              link.fetchPriority = 'low'
              link.href = href
              document.head.appendChild(link)
            }
          }` }]
      },
    },
  }
}
