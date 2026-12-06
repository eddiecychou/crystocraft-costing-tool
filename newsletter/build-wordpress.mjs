// node newsletter/build-wordpress.mjs https://<oc-host>/api/subscribe > snippet.html
import { build } from 'esbuild'
const endpoint = new URL(process.argv[2])
if (endpoint.pathname !== '/api/subscribe' || (endpoint.protocol !== 'https:' && endpoint.hostname !== '127.0.0.1')) {
  throw Error('Supply the full OC HTTPS /api/subscribe URL (or loopback preview URL).')
}
const { outputFiles } = await build({
  entryPoints: [new URL('wordpress.js', import.meta.url).pathname], bundle: true, write: false,
  format: 'iife', legalComments: 'none', define: { NEWSLETTER_ENDPOINT: JSON.stringify(endpoint.href) },
})
console.log(`<style>
.mc-modal,.mc-modal-bg{display:none!important}
.cc-news-form{display:grid;gap:.65rem;text-align:start}
.cc-news-form label{display:block}.cc-news-form input[type=email]{display:block;width:100%;box-sizing:border-box}
.cc-news-form p{margin:0;font-size:.9rem}.cc-news-form a{text-decoration:underline;color:inherit}
.cc-news-form summary,.cc-news-form button,.cc-news-launch,.cc-news-close{cursor:pointer}
.cc-news-form button,.cc-news-launch{background:#702639;color:white;border:0;padding:.65rem 1rem}
.cc-news-form button:disabled{opacity:.65}.cc-news-launch{position:fixed;bottom:1rem;left:1rem;z-index:10000}
#cc-news-dialog{color:#27221e;background:white;border:1px solid #dad2c7;padding:1.5rem;box-sizing:border-box;width:min(27rem,calc(100% - 2rem));max-height:90vh;overflow:auto}
#cc-news-dialog::backdrop{background:#18141080}#cc-news-dialog h2{margin:.5rem 2rem 1rem 0;font:1.55rem Georgia,serif}
.cc-news-close{float:right;background:white;border:0;color:#27221e;font-size:1.5rem}
</style>
<script>\n${outputFiles[0].text}</script>`)
