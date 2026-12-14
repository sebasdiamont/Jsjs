import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
import { MangaItem, SupportedFormat } from '../types/kuro';
import { KuroBinaryDb } from './storage';

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;

export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function detectFormatFromFilename(filename: string): SupportedFormat {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'cbz':
      return 'cbz';
    case 'cbr':
      return 'cbr';
    case 'zip':
      return 'zip';
    case 'pdf':
      return 'pdf';
    case 'epub':
      return 'epub';
    case 'docx':
      return 'docx';
    case 'doc':
      return 'doc';
    case 'html':
    case 'htm':
      return 'html';
    case 'txt':
      return 'txt';
    case 'md':
      return 'md';
    case 'rtf':
      return 'rtf';
    case 'odt':
      return 'odt';
    case 'fb2':
      return 'fb2';
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'webp':
    case 'gif':
    case 'bmp':
    case 'avif':
      return 'image';
    default:
      return 'other';
  }
}

function guessImageMime(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'avif') return 'image/avif';
  return 'image/jpeg';
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function generateCoverThumbnail(imageBlob: Blob, maxWidth = 360): Promise<string> {
  try {
    const bmp = await createImageBitmap(imageBlob);
    const scale = Math.min(1, maxWidth / Math.max(1, bmp.width));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bmp.close();
      return await blobToDataUrl(imageBlob);
    }
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    return canvas.toDataURL('image/jpeg', 0.84);
  } catch {
    return '';
  }
}

/**
 * Packages an array of image blobs into a valid CBZ/ZIP archive using STORE mode (level: 0)
 * for blazing-fast export speeds (milliseconds even for full manga volumes).
 */
export async function buildFastCbzArchive(
  pages: Array<{ filename?: string; blob?: Blob; bytes?: Uint8Array }>
): Promise<Uint8Array> {
  const entries: Record<string, Uint8Array> = {};
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const bytes = p.bytes ?? (p.blob ? new Uint8Array(await p.blob.arrayBuffer()) : new Uint8Array(0));
    if (bytes.length === 0) continue;
    const ext = p.filename?.split('.').pop()?.toLowerCase() || (p.blob?.type.includes('png') ? 'png' : 'webp');
    const name = p.filename || `p_${String(i + 1).padStart(4, '0')}.${ext}`;
    entries[name] = bytes;
  }
  return zipSync(entries, { level: 0 });
}

export interface ParsedEpubResult {
  title: string;
  author: string;
  description: string;
  coverDataUrl: string;
  chapters: Array<{ title: string; html: string; text: string }>;
}

export async function parseEpubFile(file: File): Promise<ParsedEpubResult> {
  const u8 = new Uint8Array(await file.arrayBuffer());
  const files = unzipSync(u8);

  let opfPath = '';
  const containerBytes = files['META-INF/container.xml'];
  if (containerBytes) {
    const xml = strFromU8(containerBytes);
    const match = xml.match(/full-path=["']([^"']+)["']/i);
    if (match?.[1]) opfPath = match[1];
  }
  if (!opfPath) {
    opfPath = Object.keys(files).find((k) => k.toLowerCase().endsWith('.opf')) || '';
  }

  const baseDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
  const opfText = opfPath && files[opfPath] ? strFromU8(files[opfPath]) : '';

  const parser = new DOMParser();
  const opfDoc = opfText ? parser.parseFromString(opfText, 'application/xml') : null;

  const title =
    opfDoc?.querySelector('title, dc\\:title')?.textContent?.trim() ||
    file.name.replace(/\.epub$/i, '');
  const author =
    opfDoc?.querySelector('creator, dc\\:creator')?.textContent?.trim() || 'Autor desconocido';
  const description =
    opfDoc?.querySelector('description, dc\\:description')?.textContent?.trim() || '';

  const manifestMap = new Map<string, { href: string; mediaType: string }>();
  opfDoc?.querySelectorAll('manifest > item').forEach((item) => {
    const id = item.getAttribute('id') || '';
    const href = item.getAttribute('href') || '';
    const mediaType = item.getAttribute('media-type') || '';
    if (id && href) manifestMap.set(id, { href: decodeURIComponent(href), mediaType });
  });

  // Find cover image
  let coverDataUrl = '';
  for (const [id, info] of manifestMap.entries()) {
    if (
      (id.toLowerCase().includes('cover') || info.href.toLowerCase().includes('cover')) &&
      info.mediaType.startsWith('image/')
    ) {
      const fullPath = baseDir + info.href;
      const bytes = files[fullPath] || files[info.href];
      if (bytes) {
        coverDataUrl = await generateCoverThumbnail(new Blob([bytes], { type: info.mediaType }));
        break;
      }
    }
  }

  // Spine order
  const spineHrefs: string[] = [];
  opfDoc?.querySelectorAll('spine > itemref').forEach((ref) => {
    const idref = ref.getAttribute('idref') || '';
    const entry = manifestMap.get(idref);
    if (entry) spineHrefs.push(baseDir + entry.href);
  });

  const htmlKeys =
    spineHrefs.length > 0
      ? spineHrefs
      : Object.keys(files)
          .filter((k) => /\.(x?html?|xml)$/i.test(k) && !k.includes('META-INF') && !k.endsWith('.opf') && !k.endsWith('.ncx'))
          .sort(naturalCompare);

  const chapters: Array<{ title: string; html: string; text: string }> = [];
  for (let i = 0; i < htmlKeys.length; i++) {
    const key = htmlKeys[i];
    const bytes = files[key] || files[decodeURIComponent(key)];
    if (!bytes) continue;
    const rawHtml = strFromU8(bytes);
    const doc = parser.parseFromString(rawHtml, 'text/html');
    const bodyText = (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
    if (bodyText.length < 10) continue;
    const chTitle =
      doc.querySelector('h1, h2, h3, title')?.textContent?.trim() || `Capítulo ${chapters.length + 1}`;
    // Remove scripts for safety
    doc.querySelectorAll('script').forEach((s) => s.remove());
    chapters.push({
      title: chTitle.slice(0, 120),
      html: doc.body?.innerHTML || `<p>${bodyText}</p>`,
      text: bodyText
    });
  }

  if (chapters.length === 0) {
    chapters.push({
      title,
      html: '<p>Libro EPUB importado sin capítulos de texto visibles.</p>',
      text: 'Libro EPUB importado sin capítulos de texto visibles.'
    });
  }

  return { title, author, description, coverDataUrl, chapters };
}

export async function importLocalFilesToLibrary(
  files: File[],
  targetSeriesId?: string | null
): Promise<MangaItem[]> {
  const results: MangaItem[] = [];

  // Group standalone images into a single comic if multiple images were imported together
  const standaloneImages = files.filter((f) => detectFormatFromFilename(f.name) === 'image');
  const nonImages = files.filter((f) => detectFormatFromFilename(f.name) !== 'image');

  if (standaloneImages.length > 0) {
    const sorted = [...standaloneImages].sort((a, b) => naturalCompare(a.name, b.name));
    const id = `manga_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const blobs = sorted.map((f) => f as Blob);
    const cover = await generateCoverThumbnail(blobs[0]);
    const totalSize = sorted.reduce((acc, f) => acc + f.size, 0);
    await KuroBinaryDb.put(id, { kind: 'manga-pages', pages: blobs });
    const title = sorted[0].name.replace(/\.[^.]+$/, '');
    results.push({
      id,
      title: sorted.length === 1 ? title : `${title} (+${sorted.length - 1})`,
      originalFilename: sorted.length === 1 ? sorted[0].name : `${title}.cbz`,
      author: 'Archivo local',
      description: `${sorted.length} imagen(es) importadas localmente.`,
      format: sorted.length === 1 ? 'image' : 'folder',
      coverPath: cover,
      pageCount: sorted.length,
      currentPage: 1,
      scrollPosition: 0,
      lastReadDate: 0,
      addedDate: Date.now(),
      status: 'reading',
      collections: ['manga'],
      tags: ['Local'],
      genre: 'General',
      readingDirection: 'webtoon',
      fileSize: totalSize,
      isFavorite: false,
      chapters: [
        {
          id: `${id}_ch1`,
          mangaId: id,
          title: 'Capítulo 1',
          chapterNumber: 1,
          pageCount: sorted.length,
          currentPage: 1,
          isRead: false
        }
      ],
      seriesId: targetSeriesId || null,
      storageType: 'internal',
      isAvailable: true,
      language: 'es'
    });
  }

  for (const file of nonImages) {
    const fmt = detectFormatFromFilename(file.name);
    const id = `manga_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const baseTitle = file.name.replace(/\.[^.]+$/, '');

    if (fmt === 'cbz' || fmt === 'zip') {
      const u8 = new Uint8Array(await file.arrayBuffer());
      const entries = unzipSync(u8);
      const imageNames = Object.keys(entries)
        .filter((k) => !k.endsWith('/') && !k.startsWith('__MACOSX') && IMAGE_EXT_REGEX.test(k))
        .sort(naturalCompare);
      const pageBlobs = imageNames.map((name) => new Blob([entries[name]], { type: guessImageMime(name) }));
      if (pageBlobs.length === 0) continue;
      const cover = await generateCoverThumbnail(pageBlobs[0]);
      await KuroBinaryDb.put(id, { kind: 'manga-pages', pages: pageBlobs });
      results.push({
        id,
        title: baseTitle,
        originalFilename: file.name,
        author: 'Archivo local',
        description: `Archivo ${fmt.toUpperCase()} con ${pageBlobs.length} páginas.`,
        format: fmt,
        coverPath: cover,
        pageCount: pageBlobs.length,
        currentPage: 1,
        scrollPosition: 0,
        lastReadDate: 0,
        addedDate: Date.now(),
        status: 'reading',
        collections: ['manga'],
        tags: [fmt.toUpperCase()],
        genre: 'Manga',
        readingDirection: 'rtl',
        fileSize: file.size,
        isFavorite: false,
        chapters: [
          {
            id: `${id}_ch1`,
            mangaId: id,
            title: baseTitle,
            chapterNumber: 1,
            pageCount: pageBlobs.length,
            currentPage: 1,
            isRead: false
          }
        ],
        seriesId: targetSeriesId || null,
        storageType: 'internal',
        isAvailable: true,
        language: 'es'
      });
    } else if (fmt === 'epub') {
      const parsed = await parseEpubFile(file);
      await KuroBinaryDb.put(id, { kind: 'book-chapters', chapters: parsed.chapters, rawFile: file });
      results.push({
        id,
        title: parsed.title,
        originalFilename: file.name,
        author: parsed.author,
        description: parsed.description || `Libro EPUB · ${parsed.chapters.length} capítulos.`,
        format: 'epub',
        coverPath: parsed.coverDataUrl,
        pageCount: parsed.chapters.length,
        currentPage: 1,
        scrollPosition: 0,
        lastReadDate: 0,
        addedDate: Date.now(),
        status: 'reading',
        collections: [],
        tags: ['EPUB'],
        genre: 'Novela',
        readingDirection: 'ltr',
        fileSize: file.size,
        isFavorite: false,
        chapters: parsed.chapters.map((c, idx) => ({
          id: `${id}_ch${idx + 1}`,
          mangaId: id,
          title: c.title,
          chapterNumber: idx + 1,
          pageCount: 1,
          currentPage: 1,
          isRead: false
        })),
        seriesId: targetSeriesId || null,
        storageType: 'internal',
        isAvailable: true,
        language: 'es'
      });
    } else if (fmt === 'pdf') {
      await KuroBinaryDb.put(id, { kind: 'pdf', file });
      results.push({
        id,
        title: baseTitle,
        originalFilename: file.name,
        author: 'Documento PDF',
        description: 'Documento PDF importado localmente.',
        format: 'pdf',
        coverPath: '',
        pageCount: 1,
        currentPage: 1,
        scrollPosition: 0,
        lastReadDate: 0,
        addedDate: Date.now(),
        status: 'reading',
        collections: [],
        tags: ['PDF'],
        genre: 'Documento',
        readingDirection: 'ltr',
        fileSize: file.size,
        isFavorite: false,
        chapters: [],
        seriesId: targetSeriesId || null,
        storageType: 'internal',
        isAvailable: true,
        language: 'es'
      });
    } else if (['txt', 'md', 'html', 'fb2', 'rtf'].includes(fmt)) {
      const rawText = await file.text();
      const paragraphs = rawText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
      const html =
        fmt === 'html'
          ? rawText
          : paragraphs.map((p) => `<p>${p.replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</p>`).join('');
      const chapters = [
        {
          title: baseTitle,
          html: html || `<p>${rawText.replace(/</g, '&lt;')}</p>`,
          text: rawText
        }
      ];
      await KuroBinaryDb.put(id, { kind: 'book-chapters', chapters, rawFile: file });
      results.push({
        id,
        title: baseTitle,
        originalFilename: file.name,
        author: 'Documento local',
        description: `Libro ${fmt.toUpperCase()} importado.`,
        format: fmt,
        coverPath: '',
        pageCount: chapters.length,
        currentPage: 1,
        scrollPosition: 0,
        lastReadDate: 0,
        addedDate: Date.now(),
        status: 'reading',
        collections: [],
        tags: [fmt.toUpperCase()],
        genre: 'Lectura',
        readingDirection: 'ltr',
        fileSize: file.size,
        isFavorite: false,
        chapters: [
          {
            id: `${id}_ch1`,
            mangaId: id,
            title: baseTitle,
            chapterNumber: 1,
            pageCount: 1,
            currentPage: 1,
            isRead: false
          }
        ],
        seriesId: targetSeriesId || null,
        storageType: 'internal',
        isAvailable: true,
        language: 'es'
      });
    }
  }

  return results;
}

export async function buildSimpleEpubBlob(params: {
  title: string;
  author: string;
  chapters: Array<{ title: string; paragraphs: string[] }>;
}): Promise<Blob> {
  const { title, author, chapters } = params;
  const files: Record<string, Uint8Array> = {};
  files['mimetype'] = strToU8('application/epub+zip');
  files['META-INF/container.xml'] = strToU8(
    `<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
  );

  const manifestItems: string[] = [];
  const spineItems: string[] = [];

  chapters.forEach((ch, idx) => {
    const fileName = `ch_${idx + 1}.xhtml`;
    manifestItems.push(`<item id="ch${idx + 1}" href="${fileName}" media-type="application/xhtml+xml"/>`);
    spineItems.push(`<itemref idref="ch${idx + 1}"/>`);
    const body = ch.paragraphs
      .map((p) => `<p>${p.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`)
      .join('\n');
    files[`OEBPS/${fileName}`] = strToU8(
      `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${ch.title.replace(/</g, '&lt;')}</title></head><body><h1>${ch.title.replace(/</g, '&lt;')}</h1>${body}</body></html>`
    );
  });

  files['OEBPS/content.opf'] = strToU8(`<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">urn:uuid:${Date.now()}</dc:identifier>
    <dc:title>${title.replace(/</g, '&lt;')}</dc:title>
    <dc:creator>${author.replace(/</g, '&lt;')}</dc:creator>
    <dc:language>es</dc:language>
  </metadata>
  <manifest>${manifestItems.join('')}</manifest>
  <spine>${spineItems.join('')}</spine>
</package>`);

  const zipped = zipSync(files, { level: 0 });
  return new Blob([zipped], { type: 'application/epub+zip' });
}
