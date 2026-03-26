import { defineConfig } from 'vite';

// Platform proxy targets
const PROXY_TARGETS = {
  twitter: 'https://x.com',
  facebook: 'https://www.facebook.com',
  instagram: 'https://www.instagram.com',
  reddit: 'https://www.reddit.com',
  youtube: 'https://www.youtube.com',
  tiktok: 'https://www.tiktok.com',
};

// Headers to strip from proxied responses (allow iframe embedding)
const STRIP_HEADERS = [
  'x-frame-options',
  'content-security-policy',
  'content-security-policy-report-only',
  'cross-origin-opener-policy',
  'cross-origin-embedder-policy',
  'cross-origin-resource-policy',
];

// Script to inject: prevents frame-busting and overrides frame detection
const ANTI_FRAMEBUSTING = `
<script data-clearview="anti-framebusting">
(function(){
  // Override top/parent references to prevent frame-busting
  try {
    if (window.self !== window.top) {
      // Prevent scripts from navigating away
      Object.defineProperty(window, '__clearview_embedded', { value: true });

      // Block top-frame navigation attempts
      var origOpen = window.open;
      window.open = function(url, target) {
        if (target === '_top' || target === '_parent') target = '_self';
        return origOpen.call(this, url, target, arguments[2]);
      };
    }
  } catch(e) {}
})();
</script>`;

// Build Vite proxy config for each platform
function buildProxyConfig() {
  const proxyConfig = {};

  for (const [platform, target] of Object.entries(PROXY_TARGETS)) {
    proxyConfig[`/proxy/${platform}`] = {
      target,
      changeOrigin: true,
      followRedirects: true,
      rewrite: (path) => path.replace(new RegExp(`^/proxy/${platform}`), '') || '/',
      configure: (proxy) => {
        // Strip iframe-blocking headers
        proxy.on('proxyRes', (proxyRes, req, res) => {
          for (const h of STRIP_HEADERS) {
            delete proxyRes.headers[h];
          }
          // Allow all origins
          proxyRes.headers['access-control-allow-origin'] = '*';

          // For HTML responses, inject anti-frame-busting script
          const contentType = proxyRes.headers['content-type'] || '';
          if (contentType.includes('text/html')) {
            // We need to modify the HTML body
            const _write = res.write;
            const _end = res.end;
            let body = [];

            // Remove content-length since we're modifying the body
            delete proxyRes.headers['content-length'];

            res.write = function (chunk) {
              body.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            };

            res.end = function (chunk) {
              if (chunk) body.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
              let html = Buffer.concat(body).toString('utf-8');

              // Inject <base> tag for sub-resource resolution
              const baseTag = `<base href="${target}/">`;
              if (html.includes('<head>')) {
                html = html.replace('<head>', `<head>${baseTag}${ANTI_FRAMEBUSTING}`);
              } else if (html.includes('<head ')) {
                html = html.replace(/<head\s[^>]*>/, (match) => `${match}${baseTag}${ANTI_FRAMEBUSTING}`);
              } else if (html.includes('<html')) {
                html = html.replace(/<html[^>]*>/, (match) => `${match}<head>${baseTag}${ANTI_FRAMEBUSTING}</head>`);
              }

              _end.call(res, html, 'utf-8');
            };
          }
        });
      },
    };
  }

  return proxyConfig;
}

// Also keep the generic /api/proxy endpoint for custom URLs
function clearviewGenericProxy() {
  return {
    name: 'clearview-generic-proxy',
    configureServer(server) {
      server.middlewares.use('/api/proxy', async (req, res) => {
        const url = new URL(req.url, 'http://localhost');
        const targetUrl = url.searchParams.get('url');

        if (!targetUrl) {
          res.writeHead(400, { 'Content-Type': 'text/plain' });
          res.end('Missing ?url= parameter');
          return;
        }

        try {
          const response = await fetch(targetUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
            },
            redirect: 'follow',
          });

          for (const h of STRIP_HEADERS) {
            response.headers.delete(h);
          }

          for (const [key, value] of response.headers.entries()) {
            if (!STRIP_HEADERS.includes(key.toLowerCase())) {
              res.setHeader(key, value);
            }
          }

          res.writeHead(response.status);
          const body = await response.arrayBuffer();
          res.end(Buffer.from(body));
        } catch (err) {
          res.writeHead(502, { 'Content-Type': 'text/plain' });
          res.end(`Proxy error: ${err.message}`);
        }
      });
    },
  };
}

export default defineConfig({
  root: '.',
  base: './',
  publicDir: 'public',
  plugins: [clearviewGenericProxy()],
  server: {
    port: 5173,
    open: false,
    proxy: buildProxyConfig(),
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
});
