import * as cheerio from 'cheerio';

const ADGUARD_DOH_URL = 'https://dns.adguard-dns.com/resolve';
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 4000;

interface CacheEntry {
  blocked: boolean;
  reason: string;
  expiresAt: number;
}

const dohCache = new Map<string, CacheEntry>();

export const SAFE_BYPASS_HOSTS = new Set([
  'dns.adguard-dns.com',
  'duckduckgo.com',
  'html.duckduckgo.com',
  'links.duckduckgo.com',
  'www.google.com',
  'google.com',
  'translate.google.com',
  'translate.google.es',
  'translate.googleusercontent.com',
  'wordbridge-traduction.lovable.app',
  'wpd.my',
  'archiveofourown.org',
  'download.archiveofourown.org',
  'archive.transformativeworks.org',
  'ao3.org',
  'www.webnovel.com',
  'm.webnovel.com',
  'img.webnovel.com',
  'www.wattpad.com',
  'api.wattpad.com',
  'w.tt',
  'www.royalroad.com',
  'www.scribblehub.com',
  'www.fanfiction.net',
  'www.fictionpress.com',
  'www.gutenberg.org',
  'standardebooks.org',
  'ncode.syosetu.com',
  'kakuyomu.jp',
  'mangadex.org',
  'uploads.mangadex.org',
  'api.mangadex.org',
  'cdn.mangadex.org',
  'challenges.cloudflare.com',
  'static.cloudflareinsights.com',
  'www.webtoons.com',
  'webtoon-phinf.pstatic.net',
  'swebtoon-phinf.pstatic.net',
  'phinf.pstatic.net',
  'i0.wp.com',
  'i1.wp.com',
  'i2.wp.com',
  'i3.wp.com',
  'mangaplus.shueisha.co.jp',
  'archive.org',
  'localhost',
  '127.0.0.1'
]);

export const LOCAL_BLOCKED_SUFFIXES = new Set([
  // Google & Major Ad Networks
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.com',
  'pagead2.googlesyndication.com',
  'tpc.googlesyndication.com',
  'fundingchoicesmessages.google.com',
  'google-analytics.com',
  'googletagmanager.com',
  'googletagservices.com',
  '2mdn.net',
  // Popunder / Manga / Video Ad Networks
  'popads.net',
  'popcash.net',
  'propellerads.com',
  'propellerclick.com',
  'adsterra.com',
  'adsterratools.com',
  'effectivegatecpm.com',
  'highperformanceformat.com',
  'topcreativeformat.com',
  'profitabledisplaynetwork.com',
  'profitablegatecpm.com',
  'exoclick.com',
  'exosrv.com',
  'realsrv.com',
  'juicyads.com',
  'trafficjunky.net',
  'trafficjunky.com',
  'trafficstars.com',
  'hilltopads.net',
  'taboola.com',
  'outbrain.com',
  'mgid.com',
  'revcontent.com',
  'adskeeper.com',
  'adskeeper.co.uk',
  'clickadu.com',
  'onclickalgo.com',
  'onclkds.com',
  'onclckmn.com',
  'onclckbnr.com',
  'monetag.com',
  'galaksion.com',
  'admaven.com',
  'ad-maven.com',
  'adtelligent.com',
  'bidgear.com',
  'adcash.com',
  'a-ads.com',
  'coinzilla.com',
  'bitmedia.io',
  'popunderjs.com',
  'betterads.co',
  'clkmon.com',
  'clkrev.com',
  'clksite.com',
  'acint.net',
  'zeroredirect1.com',
  'directrev.com',
  'richpush.co',
  'acscdn.com',
  'tsyndicate.com',
  'pushame.com',
  'notifpush.com',
  'pushwoosh.com',
  'pushground.com',
  'evadav.com',
  'rollerads.com',
  'adspyglass.com',
  'ero-advertising.com',
  'plugrush.com',
  'exdynsrv.com',
  'magsrv.com',
  'sitemaji.com',
  'popmyads.com',
  'adreactor.com',
  'adxpansion.com',
  // Programmatic Exchanges & Trackers
  'adnxs.com',
  'rubiconproject.com',
  'pubmatic.com',
  'openx.net',
  'criteo.com',
  'criteo.net',
  'adsrvr.org',
  'bidswitch.net',
  'casalemedia.com',
  'sharethrough.com',
  '33across.com',
  'triplelift.com',
  'indexww.com',
  'lijit.com',
  'sovrn.com',
  'spotxchange.com',
  'teads.tv',
  'smartadserver.com',
  'adcolony.com',
  'applovin.com',
  'vungle.com',
  'unityads.unity3d.com',
  'mc.yandex.ru',
  'yandexadexchange.net',
  'scorecardresearch.com',
  'quantserve.com',
  'connect.facebook.net',
  'analytics.tiktok.com',
  'ads-twitter.com',
  'amazon-adsystem.com',
  'media.net',
  'hotjar.com',
  'clarity.ms',
  'mixpanel.com',
  'segment.io',
  'amplitude.com',
  'chartbeat.com',
  'omtrdc.net',
  'demdex.net',
  'krxd.net',
  'bluekai.com',
  'rlcdn.com',
  'eyeota.net',
  'narrativ.com',
  'skimresources.com',
  'viglink.com',
  'go2cloud.org',
  'voluumtrk.com',
  'bemobtracks.com',
  'propeller-tracking.com',
  'adform.net',
  'serving-sys.com',
  'mathtag.com',
  'rfihub.com',
  'adroll.com',
  'bing.com/bat',
  'bat.bing.com',
  'ads.yahoo.com',
  'advertising.com',
  'turn.com',
  'yieldmo.com',
  'kargo.com',
  'undertone.com',
  'gumgum.com',
  'infolinks.com',
  'buysellads.com',
  'carbonads.com',
  'carbonads.net',
  'ethicalads.io',
  'nitropay.com',
  'mediavine.com',
  'adthrive.com',
  'raptive.com',
  'ezoic.net',
  'ezodn.com',
  'ezoic.com',
  'snigelweb.com',
  'freestar.com',
  'venatusmedia.com',
  'playwire.com',
  'vdo.ai',
  'aniview.com',
  'connatix.com',
  'primis.tech',
  'anyclip.com'
]);

const AD_HOST_PREFIX_REGEX = /^(ads?|adserver|adservice|adclick|adtrack|adsystem|pop|popunder|banner|banners|tracker|tracking|telemetry|pixel|metrics|promo|affiliate)\./i;

const AD_URL_PATH_REGEX = /(\/(?:ads?|adserver|adsystem|popunder|clickunder|pagead|prebid|vast|vpaid|outstream|banner_ads?|track_click|sponsored)\/|(?:popads|popunder|clickunder|adsterra|propeller|monetag|aclib|prebid|adsbygoogle|gpt\.js|pagead\/js|show_ads\.js|pubads_impl))/i;

const INLINE_AD_SCRIPT_REGEX = /(adsbygoogle|atOptions\s*=|popunder|clickunder|aclib\.runPop|aclib\.runAutoTag|adsterra|highperformanceformat|effectivegatecpm|propellerads|monetag|onclkds|exoclick|juicyads|mgid\.com|taboola\.com|_taboola|outbrain\.com|__adblock|blockAdBlock|fuckAdBlock|eval\(function\(p,a,c,k,e,d\))/i;

export interface AdGuardCheckResult {
  blocked: boolean;
  host: string;
  reason: string;
  source: 'local' | 'pattern' | 'doh' | 'safe' | 'disabled';
}

export function isMaliciousRedirectScheme(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return (
    lower.startsWith('intent://') ||
    lower.startsWith('market://') ||
    lower.startsWith('tel:') ||
    lower.startsWith('sms:') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('javascript:')
  );
}

export function matchesLocalAdBlocklist(host: string): boolean {
  const clean = host.trim().toLowerCase().replace(/\.$/, '');
  if (!clean) return false;
  if (SAFE_BYPASS_HOSTS.has(clean)) return false;
  if (LOCAL_BLOCKED_SUFFIXES.has(clean)) return true;

  let dotIdx = clean.indexOf('.');
  while (dotIdx >= 0 && dotIdx + 1 < clean.length) {
    const suffix = clean.substring(dotIdx + 1);
    if (LOCAL_BLOCKED_SUFFIXES.has(suffix)) return true;
    dotIdx = clean.indexOf('.', dotIdx + 1);
  }

  if (AD_HOST_PREFIX_REGEX.test(clean)) return true;
  return false;
}

export function matchesAdUrlPattern(rawUrl: string): boolean {
  if (!rawUrl) return false;
  return AD_URL_PATH_REGEX.test(rawUrl);
}

function setDohCache(host: string, blocked: boolean, reason: string) {
  if (dohCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = dohCache.keys().next().value;
    if (firstKey) dohCache.delete(firstKey);
  }
  dohCache.set(host, {
    blocked,
    reason,
    expiresAt: Date.now() + CACHE_TTL_MS
  });
}

async function queryAdGuardDoH(host: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 750);
  try {
    const res = await fetch(`${ADGUARD_DOH_URL}?name=${encodeURIComponent(host)}&type=A`, {
      headers: {
        Accept: 'application/dns-json',
        'User-Agent': 'KuroLibrary/2.5'
      },
      signal: controller.signal
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { Answer?: Array<{ data?: string }> };
    if (!Array.isArray(json.Answer)) return false;
    return json.Answer.some((ans) => {
      const data = String(ans.data || '').trim();
      return data === '0.0.0.0' || data === '::' || data === '127.0.0.1';
    });
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkUrlWithAdGuard(
  rawUrl: string,
  enabled: boolean,
  allowOnceHost?: string
): Promise<AdGuardCheckResult> {
  let host = '';
  try {
    host = new URL(rawUrl).hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    host = rawUrl.trim().toLowerCase();
  }

  if (!enabled) {
    return { blocked: false, host, reason: 'AdGuard desactivado', source: 'disabled' };
  }
  if (!host || SAFE_BYPASS_HOSTS.has(host) || (allowOnceHost && host === allowOnceHost.toLowerCase())) {
    return { blocked: false, host, reason: 'Lista segura', source: 'safe' };
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return { blocked: false, host, reason: 'IP directa', source: 'safe' };
  }

  if (matchesLocalAdBlocklist(host)) {
    return { blocked: true, host, reason: `Dominio publicitario/rastreador (${host})`, source: 'local' };
  }

  if (matchesAdUrlPattern(rawUrl)) {
    return { blocked: true, host, reason: `Patrón de anuncio/popunder detectado`, source: 'pattern' };
  }

  const cached = dohCache.get(host);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      blocked: cached.blocked,
      host,
      reason: cached.reason,
      source: cached.blocked ? 'doh' : 'safe'
    };
  }

  // Synchronous DoH check (awaited up to 750ms) so first-visit ads don't slip through!
  const blockedByDoH = await queryAdGuardDoH(host);
  const reason = blockedByDoH ? `Bloqueado por AdGuard DNS (${host})` : 'Permitido por AdGuard DNS';
  setDohCache(host, blockedByDoH, reason);
  return {
    blocked: blockedByDoH,
    host,
    reason,
    source: blockedByDoH ? 'doh' : 'safe'
  };
}

export interface SanitizedHtmlResult {
  html: string;
  title: string;
  blockedCount: number;
  blockedItems: Array<{ host: string; reason: string }>;
}

const COSMETIC_AD_SELECTORS = [
  '.adsbygoogle',
  'ins.adsbygoogle',
  '[id^="div-gpt-ad"]',
  '[id*="ad-banner"]',
  '[id*="ad_banner"]',
  '[id*="popunder"]',
  '[class*="popunder"]',
  '[class*="ad-container"]',
  '[class*="ad_container"]',
  '[class*="ads-wrapper"]',
  '[data-ad-slot]',
  '[data-ad-client]',
  '.mgbox',
  '[id^="M"][id*="ScriptRoot"]',
  '[id^="taboola-"]',
  '.OUTBRAIN',
  '.exo_wrapper'
];

export async function sanitizeHtmlWithAdGuard(
  rawHtml: string,
  pageUrl: string,
  adGuardEnabled: boolean,
  blockPopups: boolean,
  allowOnceHost?: string
): Promise<SanitizedHtmlResult> {
  const $ = cheerio.load(rawHtml);
  const title = $('title').first().text().trim() || pageUrl;
  const blockedItems: Array<{ host: string; reason: string }> = [];

  const resolveAbs = (val?: string | null): string => {
    if (!val) return '';
    try {
      return new URL(val, pageUrl).toString();
    } catch {
      return val;
    }
  };

  if (adGuardEnabled) {
    // 1. Check and strip external/inline ad scripts
    const scripts = $('script').toArray();
    const externalHostsToCheck = new Set<string>();

    for (const el of scripts) {
      const src = $(el).attr('src');
      if (src) {
        const abs = resolveAbs(src);
        try {
          const h = new URL(abs).hostname.toLowerCase();
          if (matchesLocalAdBlocklist(h) || matchesAdUrlPattern(abs)) {
            blockedItems.push({ host: h, reason: 'Script publicitario bloqueado' });
            $(el).remove();
          } else {
            externalHostsToCheck.add(abs);
          }
        } catch {
          // ignore malformed url
        }
      } else {
        const code = $(el).html() || '';
        if (INLINE_AD_SCRIPT_REGEX.test(code)) {
          blockedItems.push({ host: new URL(pageUrl).hostname, reason: 'Script inline de popunder/anuncio bloqueado' });
          $(el).remove();
        }
      }
    }

    // Parallel DoH verification for remaining third-party script hosts (capped at 12 for speed)
    const thirdPartyUrls = Array.from(externalHostsToCheck).slice(0, 12);
    if (thirdPartyUrls.length > 0) {
      const results = await Promise.all(
        thirdPartyUrls.map(async (u) => ({ url: u, check: await checkUrlWithAdGuard(u, true, allowOnceHost) }))
      );
      const dohBlockedUrls = new Set(results.filter((r) => r.check.blocked).map((r) => r.url));
      if (dohBlockedUrls.size > 0) {
        $('script[src]').each((_, el) => {
          const abs = resolveAbs($(el).attr('src'));
          if (dohBlockedUrls.has(abs)) {
            const r = results.find((x) => x.url === abs);
            blockedItems.push({ host: r?.check.host || 'ad-dns', reason: r?.check.reason || 'AdGuard DNS' });
            $(el).remove();
          }
        });
      }
    }

    // 2. Strip ad iframes, tracking pixels, and preload links
    $('iframe, frame').each((_, el) => {
      const src = resolveAbs($(el).attr('src') || $(el).attr('data-src'));
      if (!src) return;
      try {
        const h = new URL(src).hostname.toLowerCase();
        if (matchesLocalAdBlocklist(h) || matchesAdUrlPattern(src)) {
          blockedItems.push({ host: h, reason: 'Iframe publicitario bloqueado' });
          $(el).remove();
        }
      } catch {
        // ignore
      }
    });

    $('img').each((_, el) => {
      const src = resolveAbs($(el).attr('src') || $(el).attr('data-src'));
      const w = $(el).attr('width');
      const h = $(el).attr('height');
      if (src) {
        try {
          const host = new URL(src).hostname.toLowerCase();
          if (matchesLocalAdBlocklist(host) || ((w === '1' || h === '1') && matchesAdUrlPattern(src))) {
            blockedItems.push({ host, reason: 'Banner/pixel rastreador bloqueado' });
            $(el).remove();
          }
        } catch {
          // ignore
        }
      }
    });

    $('meta[http-equiv="refresh"]').each((_, el) => {
      const content = $(el).attr('content') || '';
      const match = content.match(/url=(.+)$/i);
      if (match && match[1]) {
        const target = resolveAbs(match[1].replace(/['"]/g, '').trim());
        try {
          const h = new URL(target).hostname.toLowerCase();
          if (matchesLocalAdBlocklist(h) || isMaliciousRedirectScheme(target)) {
            blockedItems.push({ host: h, reason: 'Redirección automática bloqueada' });
            $(el).remove();
          }
        } catch {
          // ignore
        }
      }
    });

    // 3. Remove known cosmetic ad slots
    for (const sel of COSMETIC_AD_SELECTORS) {
      const found = $(sel);
      if (found.length > 0) {
        blockedItems.push({ host: new URL(pageUrl).hostname, reason: `Elemento publicitario oculto (${sel})` });
        found.remove();
      }
    }
  }

  // Ensure <base href> so relative images/styles resolve from original site
  if ($('base').length === 0) {
    $('head').prepend(`<base href="${pageUrl.replace(/"/g, '&quot;')}">`);
  }

  // Inject Kuro Bridge + Runtime AdGuard Shield
  const blockedSuffixArray = JSON.stringify(Array.from(LOCAL_BLOCKED_SUFFIXES));
  const shieldScript = `
<style id="kuro-adguard-cosmetic">
  ${adGuardEnabled ? `${COSMETIC_AD_SELECTORS.join(', ')} { display: none !important; visibility: hidden !important; height: 0 !important; width: 0 !important; pointer-events: none !important; }` : ''}
</style>
<script data-kuro-shield="true">
(function() {
  var ADGUARD_ON = ${adGuardEnabled ? 'true' : 'false'};
  var BLOCK_POPUPS = ${blockPopups ? 'true' : 'false'};
  var PAGE_URL = ${JSON.stringify(pageUrl)};
  var BLOCKED_SUFFIXES = ${blockedSuffixArray};

  function hostBlocked(host) {
    if (!host) return false;
    var h = String(host).toLowerCase().replace(/\\.$/, '');
    for (var i = 0; i < BLOCKED_SUFFIXES.length; i++) {
      var s = BLOCKED_SUFFIXES[i];
      if (h === s || h.endsWith('.' + s)) return true;
    }
    return /^(ads?|adserver|pop|popunder|banner|tracker)\\./i.test(h);
  }

  function urlBlocked(raw) {
    if (!raw) return false;
    var s = String(raw);
    if (/^(intent:|market:|tel:|sms:|mailto:|javascript:)/i.test(s)) return true;
    try {
      var u = new URL(s, PAGE_URL);
      if (hostBlocked(u.hostname)) return true;
      if (/\\/(ads?|adserver|popunder|clickunder|pagead|prebid|vast)\\//i.test(u.pathname)) return true;
    } catch (e) {}
    return false;
  }

  function notifyParent(type, payload) {
    try {
      window.parent.postMessage(Object.assign({ source: 'kuro-frame', type: type }, payload || {}), '*');
    } catch (e) {}
  }

  if (ADGUARD_ON || BLOCK_POPUPS) {
    var origOpen = window.open;
    window.open = function(url) {
      if (BLOCK_POPUPS || (ADGUARD_ON && urlBlocked(url))) {
        notifyParent('adguard-blocked', { host: String(url || 'popup'), reason: 'Pop-up / popunder bloqueado' });
        return null;
      }
      return origOpen ? origOpen.apply(window, arguments) : null;
    };

    var origFetch = window.fetch;
    if (origFetch) {
      window.fetch = function(input, init) {
        var u = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        if (ADGUARD_ON && urlBlocked(u)) {
          notifyParent('adguard-blocked', { host: u, reason: 'Petición fetch publicitaria bloqueada' });
          return Promise.resolve(new Response('', { status: 204 }));
        }
        return origFetch.apply(window, arguments);
      };
    }
  }

  document.addEventListener('click', function(e) {
    var el = e.target;
    while (el && el.tagName !== 'A') el = el.parentElement;
    if (el && el.href) {
      var href = el.getAttribute('href') || '';
      if (!href || href.startsWith('#')) return;
      var abs = el.href;
      if ((BLOCK_POPUPS || ADGUARD_ON) && urlBlocked(abs)) {
        e.preventDefault();
        e.stopPropagation();
        notifyParent('adguard-blocked', { host: abs, reason: 'Enlace/redirección de anuncio bloqueado' });
        return;
      }
      if (/^https?:/i.test(abs)) {
        e.preventDefault();
        notifyParent('navigate', { url: abs });
      }
    }
  }, true);

  window.addEventListener('message', function(ev) {
    var data = ev.data;
    if (!data || data.target !== 'kuro-frame') return;
    if (data.type === 'scan-images') {
      var imgs = [];
      var seen = {};
      document.querySelectorAll('img, canvas').forEach(function(node, idx) {
        if (node.tagName === 'IMG') {
          var src = node.currentSrc || node.getAttribute('data-src') || node.getAttribute('data-original') || node.src || '';
          if (!src || src.startsWith('data:image/svg') || seen[src]) return;
          if (ADGUARD_ON && urlBlocked(src)) return;
          seen[src] = true;
          imgs.push({
            id: 'img_' + idx,
            url: src,
            width: node.naturalWidth || node.width || 0,
            height: node.naturalHeight || node.height || 0,
            alt: node.alt || ''
          });
        }
      });
      notifyParent('scan-images-result', { images: imgs, title: document.title, url: PAGE_URL });
    }
  });
})();
</script>`;

  $('head').prepend(shieldScript);

  return {
    html: $.html(),
    title,
    blockedCount: blockedItems.length,
    blockedItems
  };
}
