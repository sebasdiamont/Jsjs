export interface KuroStrings {
  isEnglish: boolean;
  tabHome: string;
  tabLibrary: string;
  tabWeb: string;
  tabDownloads: string;
  tabVideos: string;
  tabPrivate: string;
  tabSeries: string;
  tabCollections: string;
  tabHistory: string;
  tabSettings: string;
  searchPlaceholder: string;
  emptyHomeTitle: string;
  emptyHomeDesc: string;
  continueReading: string;
  featuredReading: string;
  readBtn: string;
  recentlyAdded: string;
  yourFavorites: string;
  quickCollections: string;
  viewAll: string;
  noMatchesTitle: string;
  emptyLibraryTitle: string;
  noMatchesDesc: string;
  emptyLibraryDesc: string;
  resetFilters: string;
  importFilesBtn: string;
  seriesTitle: string;
  newSeries: string;
  collectionsTitle: string;
  newCollection: string;
  historyTitle: string;
  recentActivity: string;
  noHistoryYet: string;
  adGuardTitle: string;
  adGuardOn: string;
  adGuardOff: string;
  adGuardDesc: string;
  adGuardBlockPopups: string;
  adGuardBlockedSession: string;
  adGuardSiteBlockedTitle: string;
  adGuardSiteBlockedDesc: string;
  webSearchPlaceholder: string;
  webStartTitle: string;
  webStartSubtitle: string;
  webBookmarksTitle: string;
}

export const SpanishStrings: KuroStrings = {
  isEnglish: false,
  tabHome: 'Inicio',
  tabLibrary: 'Biblioteca',
  tabWeb: 'Web',
  tabDownloads: 'Descargas',
  tabVideos: 'Vídeos',
  tabPrivate: 'Privado',
  tabSeries: 'Series',
  tabCollections: 'Colecciones',
  tabHistory: 'Historial',
  tabSettings: 'Ajustes',
  searchPlaceholder: 'Buscar título, autor, género o etiqueta...',
  emptyHomeTitle: 'Tu santuario de lectura está listo',
  emptyHomeDesc:
    'Importa libros (EPUB, PDF, DOCX, TXT, HTML...) o manga (CBZ, ZIP, imágenes) desde tu dispositivo. 100% privado.',
  continueReading: 'Continuar leyendo',
  featuredReading: 'Lectura destacada',
  readBtn: 'Leer',
  recentlyAdded: 'Añadidos recientemente',
  yourFavorites: 'Tus favoritos',
  quickCollections: 'Colecciones rápidas',
  viewAll: 'Ver todas',
  noMatchesTitle: 'Sin coincidencias en la biblioteca',
  emptyLibraryTitle: 'No hay títulos en tu biblioteca',
  noMatchesDesc: 'Prueba ajustando los filtros o la búsqueda.',
  emptyLibraryDesc: 'Importa CBZ, ZIP, PDF, EPUB, TXT o imágenes.',
  resetFilters: 'Restablecer filtros',
  importFilesBtn: 'Importar archivos',
  seriesTitle: 'Series y Tomos',
  newSeries: 'Nueva Serie',
  collectionsTitle: 'Colecciones',
  newCollection: 'Nueva',
  historyTitle: 'Estadísticas de lectura',
  recentActivity: 'Actividad reciente',
  noHistoryYet: 'Sin lecturas registradas todavía',
  adGuardTitle: 'AdGuard DNS',
  adGuardOn: 'AdGuard ON',
  adGuardOff: 'DNS Off',
  adGuardDesc: 'Filtra anuncios, popunders, rastreadores y dominios peligrosos mediante dns.adguard-dns.com.',
  adGuardBlockPopups: 'Bloquear pop-ups y redirecciones maliciosas',
  adGuardBlockedSession: 'Bloqueos en sesión',
  adGuardSiteBlockedTitle: 'Dominio bloqueado por AdGuard DNS',
  adGuardSiteBlockedDesc: 'Este dominio fue marcado como publicitario, malicioso o rastreador por AdGuard DNS.',
  webSearchPlaceholder: 'Buscar manga, cómics o escribir URL...',
  webStartTitle: 'Explorador Web de Lectura',
  webStartSubtitle:
    'Busca sitios de manga, cómics, webtoons o novelas y captura capítulos completos a tu biblioteca.',
  webBookmarksTitle: 'Accesos rápidos y marcadores'
};

export const EnglishStrings: KuroStrings = {
  isEnglish: true,
  tabHome: 'Home',
  tabLibrary: 'Library',
  tabWeb: 'Web',
  tabDownloads: 'Downloads',
  tabVideos: 'Videos',
  tabPrivate: 'Private',
  tabSeries: 'Series',
  tabCollections: 'Collections',
  tabHistory: 'History',
  tabSettings: 'Settings',
  searchPlaceholder: 'Search title, author, genre, or tag...',
  emptyHomeTitle: 'Your reading sanctuary is ready',
  emptyHomeDesc:
    'Import books (EPUB, PDF, DOCX, TXT, HTML...) or manga (CBZ, ZIP, images) directly from your device. 100% private.',
  continueReading: 'Continue reading',
  featuredReading: 'Featured read',
  readBtn: 'Read',
  recentlyAdded: 'Recently added',
  yourFavorites: 'Your favorites',
  quickCollections: 'Quick collections',
  viewAll: 'View all',
  noMatchesTitle: 'No matches in library',
  emptyLibraryTitle: 'No titles in your library',
  noMatchesDesc: 'Try adjusting your search query or filters.',
  emptyLibraryDesc: 'Import CBZ, ZIP, PDF, EPUB, TXT or images.',
  resetFilters: 'Reset filters',
  importFilesBtn: 'Import files',
  seriesTitle: 'Series & Volumes',
  newSeries: 'New Series',
  collectionsTitle: 'Collections',
  newCollection: 'New',
  historyTitle: 'Reading statistics',
  recentActivity: 'Recent activity',
  noHistoryYet: 'No reading activity yet',
  adGuardTitle: 'AdGuard DNS',
  adGuardOn: 'AdGuard ON',
  adGuardOff: 'DNS Off',
  adGuardDesc: 'Filters ads, popunders, trackers, and unsafe domains via dns.adguard-dns.com.',
  adGuardBlockPopups: 'Block pop-ups & malicious redirects',
  adGuardBlockedSession: 'Blocked this session',
  adGuardSiteBlockedTitle: 'Domain blocked by AdGuard DNS',
  adGuardSiteBlockedDesc: 'This domain was flagged as an ad, tracker, or malicious host by AdGuard DNS.',
  webSearchPlaceholder: 'Search manga, comics, or enter URL...',
  webStartTitle: 'Web Reading Explorer',
  webStartSubtitle:
    'Search manga, comics, webtoons, or any site and capture full pages directly into your local library.',
  webBookmarksTitle: 'Quick portals & bookmarks'
};

export function resolveStrings(lang: 'system' | 'es' | 'en'): KuroStrings {
  if (lang === 'en') return EnglishStrings;
  if (lang === 'es') return SpanishStrings;
  const navLang = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'es';
  return navLang.startsWith('en') ? EnglishStrings : SpanishStrings;
}
