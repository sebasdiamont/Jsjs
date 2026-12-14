# Kuro Library (React + Express)

Biblioteca personal offline-first y estudio multimedia para lectura de manga, cómics, manhwa, webtoons, novelas digitales, reproducción de vídeo, bóveda cifrada y mejora de imágenes con IA.

## Características principales

- **Biblioteca y Lectores**:
  - Importación local de `.cbz`, `.zip`, `.epub`, `.pdf`, `.txt`, `.md`, `.html`, `.fb2`, `.rtf` e imágenes.
  - Lector de Manga con modos **Cascada Webtoon**, **Manga RTL**, **Cómic LTR**, escala ajustable, rotación, brillo, inversión de color y marcadores.
  - Lector de Libros y EPUB con tipografía personalizable, temas (Claro, Sepia, Oscuro, AMOLED) y narración por voz (Web Speech TTS).
  - Organización por **Series / Tomos**, **Colecciones**, **Historial y Estadísticas**.
- **Estudio de Mejora de Imágenes IA (Control Manual + Descarga Instantánea)**:
  - Carga 1 o múltiples imágenes locales o capítulos completos desde la biblioteca.
  - La mejora **no se inicia automáticamente**: selecciona primero el modelo, escala (`2×` / `4×`) y formato de salida, y pulsa el botón **Mejorar imagen** (o **Mejorar todas**) debajo de la vista previa.
  - Pre-codificación en memoria para descargas instantáneas, con elección explícita entre **Descargar de una en una** o **Descargar en un archivo** (`.cbz` / `.zip` sin compresión lenta).
- **Zona Web con AdGuard DNS y Escudo Anti-Popups**:
  - Proxy web integrado (`/api/web/frame`) con verificación síncrona vía AdGuard DoH (`dns.adguard-dns.com`), lista local de +250 redes publicitarias/popunder, limpieza HTML en servidor y bloqueo de pop-ups/redirecciones en tiempo de ejecución.
  - Captura de capítulos de manga a `.cbz` y extracción de novelas web a `.epub`.
- **Videoteca y Bóveda Privada AES-256**:
  - Reproductor de vídeo con velocidad variable, persistencia de posición y soporte de subtítulos `.srt`.
  - Bóveda privada protegida con contraseña mediante `PBKDF2` + `AES-GCM` 256-bit sobre IndexedDB.

## Ejecución local

```bash
npm install
npm run dev
```

El servidor Express + Vite escucha en `http://0.0.0.0:3000`.
