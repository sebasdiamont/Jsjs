import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import * as cheerio from 'cheerio';
import { checkUrlWithAdGuard, isMaliciousRedirectScheme, sanitizeHtmlWithAdGuard } from './server/adguard.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '12mb' }));

  // 1. AdGuard DNS-over-HTTPS + Local Blocklist Check Endpoint
  app.get('/api/adguard/check', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const enabled = req.query.enabled !== '0' && req.query.enabled !== 'false';
    const allowOnceHost = String(req.query.allowOnceHost || '').trim() || undefined;
    if (!rawUrl) {
      return res.status(400).json({ error: 'Falta el parámetro url' });
    }
    const result = await checkUrlWithAdGuard(rawUrl, enabled, allowOnceHost);
    return res.json(result);
  });

  // 2. Sanitized Web Frame Proxy for Zona Web (with full AdGuard blocking & popup shield)
  app.get('/api/web/frame', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const adGuardEnabled = req.query.adguard !== '0' && req.query.adguard !== 'false';
    const blockPopups = req.query.blockPopups !== '0' && req.query.blockPopups !== 'false';
    const allowOnceHost = String(req.query.allowOnceHost || '').trim() || undefined;

    if (!rawUrl || (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://'))) {
      return res.status(400).send('URL inválida');
    }

    if (blockPopups && isMaliciousRedirectScheme(rawUrl)) {
      return res.status(403).send('Redirección bloqueada por AdGuard.');
    }

    const check = await checkUrlWithAdGuard(rawUrl, adGuardEnabled, allowOnceHost);
    if (check.blocked) {
      return res.status(403).json({
        blockedByAdGuard: true,
        host: check.host,
        reason: check.reason,
        source: check.source
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const upstream = await fetch(rawUrl, {
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
        },
        redirect: 'follow',
        signal: controller.signal
      });

      const finalUrl = upstream.url || rawUrl;
      const finalCheck = await checkUrlWithAdGuard(finalUrl, adGuardEnabled, allowOnceHost);
      if (finalCheck.blocked) {
        return res.status(403).json({
          blockedByAdGuard: true,
          host: finalCheck.host,
          reason: finalCheck.reason,
          source: finalCheck.source
        });
      }

      const contentType = upstream.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.setHeader('Content-Type', contentType || 'application/octet-stream');
        return res.send(buf);
      }

      const rawHtml = await upstream.text();
      const sanitized = await sanitizeHtmlWithAdGuard(
        rawHtml,
        finalUrl,
        adGuardEnabled,
        blockPopups,
        allowOnceHost
      );

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Kuro-Final-Url', encodeURIComponent(finalUrl));
      res.setHeader('X-Kuro-Page-Title', encodeURIComponent(sanitized.title));
      res.setHeader('X-Kuro-Adguard-Blocked', String(sanitized.blockedCount));
      res.setHeader(
        'X-Kuro-Adguard-Items',
        encodeURIComponent(JSON.stringify(sanitized.blockedItems.slice(0, 20)))
      );
      return res.send(sanitized.html);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error de red al cargar la página';
      return res.status(502).send(`
        <!doctype html>
        <html lang="es">
          <body style="background:#0B0C10;color:#F4F5F8;font-family:sans-serif;padding:32px;text-align:center;">
            <h2>No se pudo cargar la página</h2>
            <p style="color:#A6ACBE;">${msg.replace(/</g, '&lt;')}</p>
          </body>
        </html>
      `);
    } finally {
      clearTimeout(timer);
    }
  });

  // 3. Extract Manga Images, Novel Chapters, or Video Links from any URL
  app.post('/api/web/extract', async (req, res) => {
    const rawUrl = String(req.body?.url || '').trim();
    const mode = String(req.body?.mode || 'manga').toLowerCase();
    const adGuardEnabled = req.body?.adGuardEnabled !== false;

    if (!rawUrl || (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://'))) {
      return res.status(400).json({ error: 'Introduce una URL válida (http:// o https://)' });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16_000);
    try {
      const upstream = await fetch(rawUrl, {
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
        },
        redirect: 'follow',
        signal: controller.signal
      });
      if (!upstream.ok) {
        return res.status(upstream.status).json({ error: `El servidor respondió HTTP ${upstream.status}` });
      }
      const finalUrl = upstream.url || rawUrl;
      const html = await upstream.text();
      const $ = cheerio.load(html);
      const title =
        $('meta[property="og:title"]').attr('content')?.trim() ||
        $('h1').first().text().trim() ||
        $('title').first().text().trim() ||
        'Sin título';
      const author =
        $('meta[name="author"]').attr('content')?.trim() ||
        $('[rel="author"], .author, .entry-author').first().text().trim() ||
        new URL(finalUrl).hostname;

      const resolveAbs = (u?: string | null) => {
        if (!u) return '';
        try {
          return new URL(u, finalUrl).toString();
        } catch {
          return '';
        }
      };

      if (mode === 'novel') {
        const paragraphs: string[] = [];
        const container = $('article, main, .chapter-content, .entry-content, .reading-content, #chapter-content, .userstuff').first();
        const scope = container.length ? container : $('body');
        scope.find('script, style, nav, footer, aside, .adsbygoogle').remove();
        scope.find('p, h2, h3').each((_, el) => {
          const text = $(el).text().replace(/\s+/g, ' ').trim();
          if (text.length > 12) paragraphs.push(text);
        });
        const chapterLinks: Array<{ title: string; url: string }> = [];
        const seenLinks = new Set<string>();
        $('a[href]').each((_, el) => {
          const href = resolveAbs($(el).attr('href'));
          const text = $(el).text().replace(/\s+/g, ' ').trim();
          if (
            href &&
            !seenLinks.has(href) &&
            /cap[ií]tulo|chapter|ch[-_]?\d+|ep[-_]?\d+/i.test(text + ' ' + href)
          ) {
            seenLinks.add(href);
            chapterLinks.push({ title: text || href, url: href });
          }
        });
        return res.json({
          finalUrl,
          title,
          author,
          coverUrl: resolveAbs($('meta[property="og:image"]').attr('content')),
          paragraphs,
          chapterLinks: chapterLinks.slice(0, 60)
        });
      }

      if (mode === 'video') {
        const videos: Array<{ url: string; quality: string; type: string }> = [];
        const seenV = new Set<string>();
        $('video source, video').each((_, el) => {
          const src = resolveAbs($(el).attr('src'));
          if (src && !seenV.has(src)) {
            seenV.add(src);
            videos.push({ url: src, quality: 'Original', type: src.includes('.m3u8') ? 'HLS' : 'MP4' });
          }
        });
        const matches = html.match(/https?:\/\/[^\s"'<>]+\.(?:mp4|webm|m3u8)(?:\?[^\s"'<>]*)?/gi) || [];
        for (const m of matches) {
          if (!seenV.has(m)) {
            seenV.add(m);
            videos.push({ url: m, quality: 'Detectado', type: m.includes('.m3u8') ? 'HLS' : 'MP4' });
          }
        }
        return res.json({ finalUrl, title, videos: videos.slice(0, 20) });
      }

      // Default: manga images & chapter links
      const images: Array<{ id: string; url: string; alt: string }> = [];
      const seenImg = new Set<string>();
      $('img').each((idx, el) => {
        const rawSrc =
          $(el).attr('data-src') ||
          $(el).attr('data-original') ||
          $(el).attr('data-lazy-src') ||
          $(el).attr('src');
        const abs = resolveAbs(rawSrc);
        if (!abs || abs.startsWith('data:image/svg') || seenImg.has(abs)) return;
        seenImg.add(abs);
        images.push({ id: `web_img_${idx}`, url: abs, alt: $(el).attr('alt') || '' });
      });

      const filteredImages: typeof images = [];
      for (const img of images) {
        if (adGuardEnabled) {
          const chk = await checkUrlWithAdGuard(img.url, true);
          if (chk.blocked) continue;
        }
        filteredImages.push(img);
      }

      const chapterLinks: Array<{ title: string; url: string }> = [];
      const seenCh = new Set<string>();
      $('a[href]').each((_, el) => {
        const href = resolveAbs($(el).attr('href'));
        const text = $(el).text().replace(/\s+/g, ' ').trim();
        if (href && !seenCh.has(href) && /cap|chapter|ch[-_]?\d+|episod/i.test(text + ' ' + href)) {
          seenCh.add(href);
          chapterLinks.push({ title: text || href, url: href });
        }
      });

      return res.json({
        finalUrl,
        title,
        author,
        coverUrl: resolveAbs($('meta[property="og:image"]').attr('content')) || filteredImages[0]?.url || '',
        images: filteredImages.slice(0, 120),
        chapterLinks: chapterLinks.slice(0, 80)
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al extraer contenido';
      return res.status(502).json({ error: msg });
    } finally {
      clearTimeout(timer);
    }
  });

  // 4. High-Speed Streaming Asset Proxy (bypasses CORS + avoids artificial speed limits)
  app.get('/api/web/fetch-asset', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const referer = String(req.query.referer || '').trim();
    if (!rawUrl || (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://'))) {
      return res.status(400).send('URL inválida');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const upstream = await fetch(rawUrl, {
        headers: {
          'User-Agent': BROWSER_UA,
          ...(referer ? { Referer: referer } : {}),
          Accept: '*/*'
        },
        redirect: 'follow',
        signal: controller.signal
      });
      if (!upstream.ok) {
        return res.status(upstream.status).send(`HTTP ${upstream.status}`);
      }
      const ct = upstream.headers.get('content-type') || 'application/octet-stream';
      const cd = upstream.headers.get('content-disposition');
      res.setHeader('Content-Type', ct);
      if (cd) res.setHeader('Content-Disposition', cd);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      const buf = Buffer.from(await upstream.arrayBuffer());
      return res.send(buf);
    } catch {
      return res.status(502).send('No se pudo descargar el recurso');
    } finally {
      clearTimeout(timer);
    }
  });

  // Vite dev middleware or production static files
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kuro Library server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
