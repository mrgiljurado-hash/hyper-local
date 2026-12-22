// UI strings in English and Spanish. Content (events, deals, episodes) stays in
// the language it was published in and is tagged with `languages`.

const STRINGS = {
  en: {
    tagline: 'Only local. Only here.', taglineA: 'Only local.', taglineB: 'Only here.',
    taglineSub: 'Community radio, local podcasts, events and deals from locally owned businesses in the Triangle.',
    home: 'Home', listen: 'Listen', events: 'Events', deals: 'Deals', saved: 'Saved',
    language: 'Language',
    near: 'within {r} mi', useLocation: 'Use my location', nearYou: 'Near you',
    locating: 'Finding you…', locationDenied: "We couldn't get your location, so we're showing the whole Triangle.",
    liveNow: 'Live now', nowPlaying: 'Now playing', play: 'Play', pause: 'Pause', stop: 'Stop',
    tapToListen: 'Tap to listen live',
    localStations: 'Local stations', moreStations: 'More stations nearby', localPodcasts: 'Local podcasts',
    latestEpisode: 'Latest episode', noEpisodes: 'Episodes appear once the feed is added.',
    stationsOffline: "Couldn't reach the station directory right now. Showing featured stations.",
    streamError: "This station's stream isn't available right now.",
    comingUp: 'Coming up', seeAll: 'See all', dealsNear: 'Deals near you',
    all: 'All', free: 'Free', family: 'Family-friendly', inSpanish: 'In Spanish',
    students: 'Students', endsToday: 'Ends today', food: 'Food', studentId: 'Student ID',
    howToRedeem: 'How to redeem', code: 'Code', details: 'Details & tickets',
    eventsLede: 'Events in the next month.', dealsLede: 'Local discounts for everyone. Students, tap Students for ID-only deals.',
    listenLede: 'Community radio and podcasts made here.',
    savedLede: 'Everything you hearted.', savedEmpty: 'Tap the heart on a station, event or deal to save it here.',
    noResults: 'Nothing here yet. Try another filter.',
    save: 'Save', saved_: 'Saved', sample: 'Sample', sampleNote: 'Items marked Sample are placeholders. Replace them before launch.',
    today: 'Today', tomorrow: 'Tomorrow',
    submitEvent: 'Hosting something local?', submitEventSub: 'Submit your event to be listed',
    postDeal: 'Own a local business?', postDealSub: 'Post a deal on Hyper Local',
    stations: 'Stations', episodes: 'Episodes', promoted: 'Promoted', via: 'via', onSpotify: 'on Spotify',
    listenOnWebsite: 'Listen on website', playsOnWebsite: "Plays on the station's website for now",
    radio: 'Radio', podcasts: 'Podcasts', liveRadio: 'Live radio', allStations: 'All stations',
    allPodcasts: 'All podcasts', upcomingEvents: 'Upcoming events',
    radioLede: 'Live community radio from around the Triangle. Tap play to listen now.',
    podcastsLede: 'Shows made by your neighbors. Pick one to see its episodes.',
    episodesCount: '{n} episodes', english: 'English', spanish: 'Español',
    backToPodcasts: 'All podcasts', latestEpisodes: 'Latest episodes', seeEpisodes: 'See episodes',
    live: 'Live', onDemand: 'On demand', listenOnSpotify: 'Listen on Spotify',
    podcastNotFound: "We couldn't find that podcast.", openSaved: 'Saved items',
    episodesUnavailable: "Episodes couldn't load right now. Please try again in a moment.",
    spots: 'Local spots', spotsTab: 'Local spots', localSpots: 'Local spots', allSpots: 'All local spots',
    spotsLede: 'Locally owned places to eat, drink, shop and do things.',
    categories: 'Categories', filters: 'Filters',
    cat_eat: 'Eat', cat_coffee: 'Coffee & sweets', cat_drink: 'Drink', cat_experiences: 'Experiences',
    cat_shop: 'Shop', cat_wellness: 'Wellness', cat_services: 'Services',
    f_open: 'Open now', f_students: 'Student deals', f_spanish: 'Se habla español', f_family: 'Family-friendly',
    f_latino: 'Latino-owned', f_black: 'Black-owned', f_women: 'Women-owned',
    owned_latino: 'Latino-owned', owned_black: 'Black-owned', owned_women: 'Women-owned',
    seHabla: 'Se habla español', openNow: 'Open now', closedNow: 'Closed now',
    sponsored: 'Sponsored', featured: 'Featured', deal: 'Deal', studentDeal: 'Student deal', studentDeals: 'Student deals',
    directions: 'Directions', website: 'Website', hours: 'Hours', hoursUnknown: 'Check with the business before you go.',
    day_sun: 'Sun', day_mon: 'Mon', day_tue: 'Tue', day_wed: 'Wed', day_thu: 'Thu', day_fri: 'Fri', day_sat: 'Sat',
    closedDay: 'Closed',
    spotNotFound: "We couldn't find that place.",
    ownBusiness: 'Own a local business?', ownBusinessSub: 'Get a free listing, or get Featured', listMailSubject: 'Local spot for Hyper Local',
    claimTitle: 'Is this your business?', claimSub: 'Claim this free listing to update it or get Featured', claimMailSubject: 'Claim listing',
    getFeatured: 'Want to stand out?', getFeaturedSub: 'Get Featured: photos, a deal and the top of your category', featureMailSubject: 'Get Featured',
    unclaimedNote: "This listing uses the business's public information and hasn't been claimed yet.",
    spotsSampleNote: 'Places marked "Sample" are made up to show how Featured and Sponsored listings will look. Every other place is real.',
    townHall: 'Town Hall', townHallLede: 'What your town council decided, in the town\'s own words, and how to have your say.',
    thisWeekTownHall: 'Town Hall this week', townHallCardSub: 'Council decisions and upcoming meetings in Carrboro and Chapel Hill',
    nextMeeting: 'Next meeting', whatTheyDecided: 'What they decided', haveYourSay: 'Have your say', recentMeetings: 'Recent meetings',
    officialRecapFrom: 'Official recap from the {source}', readOfficial: 'Read the full official recap',
    recapEnglishOnly: 'The town publishes this recap in English only.',
    noRecapYet: '{town} hasn\'t posted its recap of the last meeting yet. Here are the agenda and video:',
    nextFromUpdate: 'From the town\'s latest official update. The agenda is usually posted a few days before.',
    postedOn: 'Posted {date}', recapBehind: '{town} hasn\'t posted its recap of the {date} meeting yet. Agenda and video:',
    earlierRecaps: 'Earlier recaps', noUpcoming: 'No meeting is scheduled yet.', meetingsOffline: "We couldn't load the meeting list right now.",
    agenda: 'Agenda', minutes: 'Minutes', video: 'Video', meetingDetails: 'Meeting details', watchLive: 'Watch live', allMeetings: 'All meetings, agendas and videos',
    townHallNote: 'Summaries come straight from each town\'s official recap. Hyper Local doesn\'t write or edit them.',
    explore: 'Explore', town: 'Town', you: 'You',
    segLive: 'Live', segShows: 'Shows', segEvents: 'Things to do', segPlaces: 'Places', segOutdoors: 'Outdoors',
    segCouncil: 'Council', segSchools: 'Schools', segAround: 'Getting around',
    greetMorning: 'Good morning', greetAfternoon: 'Good afternoon', greetEvening: 'Good evening',
    todaySub: "Here's what's good near {place}.", nearYouShort: 'you',
    heads_up: 'Heads up', moreToListen: 'More to listen to', tonightNear: 'Tonight, close by',
    moreToDo: 'More things to do', forFamilies: 'For families', yourCouncil: '{town} council', aSpotNearby: 'A spot nearby', morePlaces: 'More places',
    getOutside: 'Get outside', localShows: 'From local shows',
    makeItYours: 'What do you love?', makeItYoursSub: "Pick a few and Today will show more of it. You can change this anytime in You.", done: 'Done',
    love_music: 'Music & radio', love_food: 'Food & drink', love_outdoors: 'Outdoors', love_family: 'Family & kids', love_deals: 'Deals', love_civic: 'Local news & government',
    whatYouLove: 'What you love', whatYouLoveSub: 'Today shows more of these.', yourArea: 'Your area',
    outdoorsLede: 'Trails and greenways, closest first.', trailsNote: 'Trail facts come from each town\'s trail page. Check the town page before you go after storms.', checkStatus: 'Check status',
    schoolsLede: 'School and library news from official sources.', latestOfficial: 'Latest official updates', noOfficialNews: 'No new official updates right now.',
    schoolDistricts: 'School districts', closingsTip: 'Closings and delays are posted first on each district\'s website.', libraries: 'Libraries',
    aroundLede: 'Parking, road closures and detours from official sources.', whereToCheck: 'Where to check',
    allDay: 'All day', timeTbd: 'Time: see details',
    loadMore: 'Load more ({n})', featuredStations: 'Featured stations', allLocalStations: 'All stations',
    featuredPodcasts: 'Featured podcasts', allLocalPodcasts: 'All local podcasts',
    miAway: '{d} mi', error: 'Something went wrong loading this page.', retry: 'Try again',
  },
  es: {
    tagline: 'Solo local. Solo aquí.', taglineA: 'Solo local.', taglineB: 'Solo aquí.',
    taglineSub: 'Radio comunitaria, podcasts locales, eventos y ofertas de negocios locales del Triángulo.',
    home: 'Inicio', listen: 'Escuchar', events: 'Eventos', deals: 'Ofertas', saved: 'Guardado',
    language: 'Idioma',
    near: 'a {r} mi', useLocation: 'Usar mi ubicación', nearYou: 'Cerca de ti',
    locating: 'Buscando tu ubicación…', locationDenied: 'No pudimos obtener tu ubicación; mostramos todo el Triángulo.',
    liveNow: 'En vivo', nowPlaying: 'Sonando ahora', play: 'Reproducir', pause: 'Pausar', stop: 'Detener',
    tapToListen: 'Toca para escuchar en vivo',
    localStations: 'Estaciones locales', moreStations: 'Más estaciones cercanas', localPodcasts: 'Podcasts locales',
    latestEpisode: 'Último episodio', noEpisodes: 'Los episodios aparecen cuando se agrega el feed.',
    stationsOffline: 'No pudimos conectar con el directorio de estaciones. Mostramos las destacadas.',
    streamError: 'La transmisión de esta estación no está disponible ahora.',
    comingUp: 'Próximamente', seeAll: 'Ver todo', dealsNear: 'Ofertas cerca de ti',
    all: 'Todo', free: 'Gratis', family: 'Para familias', inSpanish: 'En español',
    students: 'Estudiantes', endsToday: 'Termina hoy', food: 'Comida', studentId: 'ID de estudiante',
    howToRedeem: 'Cómo canjear', code: 'Código', details: 'Detalles y boletos',
    eventsLede: 'Eventos del próximo mes.', dealsLede: 'Descuentos locales para todos. Estudiantes: toquen Estudiantes para ofertas con ID.',
    listenLede: 'Radio comunitaria y podcasts hechos aquí.',
    savedLede: 'Todo lo que marcaste con corazón.', savedEmpty: 'Toca el corazón en una estación, evento u oferta para guardarlo aquí.',
    noResults: 'Todavía no hay nada aquí. Prueba otro filtro.',
    save: 'Guardar', saved_: 'Guardado', sample: 'Muestra', sampleNote: 'Lo marcado como Muestra es provisional. Reemplázalo antes del lanzamiento.',
    today: 'Hoy', tomorrow: 'Mañana',
    submitEvent: '¿Organizas algo local?', submitEventSub: 'Envía tu evento para publicarlo',
    postDeal: '¿Tienes un negocio local?', postDealSub: 'Publica una oferta en Hyper Local',
    stations: 'Estaciones', episodes: 'Episodios', promoted: 'Promocionado', via: 'vía', onSpotify: 'en Spotify',
    listenOnWebsite: 'Escuchar en su sitio web', playsOnWebsite: 'Por ahora se escucha en el sitio de la estación',
    radio: 'Radio', podcasts: 'Podcasts', liveRadio: 'Radio en vivo', allStations: 'Todas las estaciones',
    allPodcasts: 'Todos los podcasts', upcomingEvents: 'Próximos eventos',
    radioLede: 'Radio comunitaria en vivo de todo el Triángulo. Toca reproducir para escuchar ahora.',
    podcastsLede: 'Programas hechos por tus vecinos. Elige uno para ver sus episodios.',
    episodesCount: '{n} episodios', english: 'English', spanish: 'Español',
    backToPodcasts: 'Todos los podcasts', latestEpisodes: 'Episodios recientes', seeEpisodes: 'Ver episodios',
    live: 'En vivo', onDemand: 'A la carta', listenOnSpotify: 'Escuchar en Spotify',
    podcastNotFound: 'No encontramos ese podcast.', openSaved: 'Guardados',
    episodesUnavailable: 'Los episodios no cargaron en este momento. Inténtalo de nuevo en un rato.',
    spots: 'Lugares locales', spotsTab: 'Lugares', localSpots: 'Lugares locales', allSpots: 'Todos los lugares',
    spotsLede: 'Negocios locales para comer, beber, comprar y hacer cosas.',
    categories: 'Categorías', filters: 'Filtros',
    cat_eat: 'Comer', cat_coffee: 'Café y dulces', cat_drink: 'Beber', cat_experiences: 'Experiencias',
    cat_shop: 'Compras', cat_wellness: 'Bienestar', cat_services: 'Servicios',
    f_open: 'Abierto ahora', f_students: 'Ofertas para estudiantes', f_spanish: 'Se habla español', f_family: 'Para toda la familia',
    f_latino: 'De dueños latinos', f_black: 'De dueños afroamericanos', f_women: 'De dueñas mujeres',
    owned_latino: 'De dueños latinos', owned_black: 'De dueños afroamericanos', owned_women: 'De dueñas mujeres',
    seHabla: 'Se habla español', openNow: 'Abierto', closedNow: 'Cerrado',
    sponsored: 'Patrocinado', featured: 'Destacado', deal: 'Oferta', studentDeal: 'Oferta para estudiantes', studentDeals: 'Ofertas estudiantes',
    directions: 'Cómo llegar', website: 'Sitio web', hours: 'Horario', hoursUnknown: 'Confirma con el negocio antes de ir.',
    day_sun: 'Dom', day_mon: 'Lun', day_tue: 'Mar', day_wed: 'Mié', day_thu: 'Jue', day_fri: 'Vie', day_sat: 'Sáb',
    closedDay: 'Cerrado',
    spotNotFound: 'No encontramos ese lugar.',
    ownBusiness: '¿Tienes un negocio local?', ownBusinessSub: 'Aparece gratis o como Destacado', listMailSubject: 'Lugar local para Hyper Local',
    claimTitle: '¿Este negocio es tuyo?', claimSub: 'Reclama esta ficha gratuita para actualizarla o destacarla', claimMailSubject: 'Reclamar ficha',
    getFeatured: '¿Quieres destacar?', getFeaturedSub: 'Hazte Destacado: fotos, una oferta y el primer lugar de tu categoría', featureMailSubject: 'Hacerme Destacado',
    unclaimedNote: 'Esta ficha usa la información pública del negocio y todavía no ha sido reclamada.',
    spotsSampleNote: 'Los lugares marcados como "Muestra" son inventados para mostrar cómo se verán los Destacados y Patrocinados. Todos los demás son reales.',
    townHall: 'Gobierno local', townHallLede: 'Lo que decidió el concejo de tu ciudad, en sus propias palabras, y cómo participar.',
    thisWeekTownHall: 'Gobierno local esta semana', townHallCardSub: 'Decisiones del concejo y próximas reuniones en Carrboro y Chapel Hill',
    nextMeeting: 'Próxima reunión', whatTheyDecided: 'Lo que decidieron', haveYourSay: 'Participa', recentMeetings: 'Reuniones recientes',
    officialRecapFrom: 'Resumen oficial del {source}', readOfficial: 'Lee el resumen oficial completo',
    recapEnglishOnly: 'El ayuntamiento publica este resumen solo en inglés.',
    noRecapYet: '{town} todavía no ha publicado el resumen de la última reunión. Aquí están la agenda y el video:',
    nextFromUpdate: 'Según la última actualización oficial del ayuntamiento. La agenda suele publicarse unos días antes.',
    postedOn: 'Publicado el {date}', recapBehind: '{town} todavía no publica el resumen de la reunión del {date}. Agenda y video:',
    earlierRecaps: 'Resúmenes anteriores', noUpcoming: 'Todavía no hay una reunión programada.', meetingsOffline: 'No pudimos cargar la lista de reuniones en este momento.',
    agenda: 'Agenda', minutes: 'Acta', video: 'Video', meetingDetails: 'Detalles de la reunión', watchLive: 'Ver en vivo', allMeetings: 'Todas las reuniones, agendas y videos',
    townHallNote: 'Los resúmenes vienen directamente del resumen oficial de cada ayuntamiento. Hyper Local no los escribe ni los edita.',
    explore: 'Explorar', town: 'Comunidad', you: 'Tú',
    segLive: 'En vivo', segShows: 'Programas', segEvents: 'Qué hacer', segPlaces: 'Lugares', segOutdoors: 'Aire libre',
    segCouncil: 'Concejo', segSchools: 'Escuelas', segAround: 'Cómo moverte',
    greetMorning: 'Buenos días', greetAfternoon: 'Buenas tardes', greetEvening: 'Buenas noches',
    todaySub: 'Esto es lo bueno cerca de {place}.', nearYouShort: 'ti',
    heads_up: 'Atención', moreToListen: 'Más para escuchar', tonightNear: 'Esta noche, cerca',
    moreToDo: 'Más cosas que hacer', forFamilies: 'Para familias', yourCouncil: 'Concejo de {town}', aSpotNearby: 'Un lugar cerca', morePlaces: 'Más lugares',
    getOutside: 'Sal a caminar', localShows: 'De programas locales',
    makeItYours: '¿Qué te gusta?', makeItYoursSub: 'Elige algunos y Hoy te mostrará más de eso. Puedes cambiarlo cuando quieras en Tú.', done: 'Listo',
    love_music: 'Música y radio', love_food: 'Comida y bebida', love_outdoors: 'Aire libre', love_family: 'Familia y niños', love_deals: 'Ofertas', love_civic: 'Noticias y gobierno local',
    whatYouLove: 'Lo que te gusta', whatYouLoveSub: 'Hoy te muestra más de esto.', yourArea: 'Tu zona',
    outdoorsLede: 'Senderos y caminos verdes, los más cercanos primero.', trailsNote: 'Los datos de cada sendero vienen de la página oficial del pueblo. Revísala antes de ir después de una tormenta.', checkStatus: 'Revisa el estado',
    schoolsLede: 'Noticias de escuelas y bibliotecas de fuentes oficiales.', latestOfficial: 'Últimas noticias oficiales', noOfficialNews: 'No hay noticias oficiales nuevas por ahora.',
    schoolDistricts: 'Distritos escolares', closingsTip: 'Los cierres y retrasos se publican primero en el sitio de cada distrito.', libraries: 'Bibliotecas',
    aroundLede: 'Estacionamiento, cierres de calles y desvíos de fuentes oficiales.', whereToCheck: 'Dónde revisar',
    allDay: 'Todo el día', timeTbd: 'Hora: ver detalles',
    loadMore: 'Cargar más ({n})', featuredStations: 'Estaciones destacadas', allLocalStations: 'Todas las estaciones',
    featuredPodcasts: 'Podcasts destacados', allLocalPodcasts: 'Todos los podcasts locales',
    miAway: '{d} mi', error: 'Algo salió mal al cargar esta página.', retry: 'Intentar de nuevo',
  },
};

let lang = (() => {
  try {
    const saved = localStorage.getItem('hl.lang');
    if (saved === 'en' || saved === 'es') return saved;
  } catch { /* storage unavailable */ }
  return (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
})();

export const getLang = () => lang;
export function setLang(next) {
  lang = next === 'es' ? 'es' : 'en';
  try { localStorage.setItem('hl.lang', lang); } catch { /* ignore */ }
  document.documentElement.lang = lang;
}

export function t(key, vars = {}) {
  const s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export const locale = () => (lang === 'es' ? 'es-US' : 'en-US');

// Content fields can be plain text or { en, es }; pick the user's language.
// Tag words used in content (event, station and deal tags) -> Spanish.
// Tags not listed here are shown as written.
const TAGS_ES = {
  'Art': 'Arte', 'Arts & Theatre': 'Arte y teatro', 'Books': 'Libros', 'Community': 'Comunidad',
  'Community radio': 'Radio comunitaria', 'Crafts': 'Manualidades', 'Dance': 'Baile',
  'Downtown Raleigh': 'Centro de Raleigh', 'Family': 'Familia', 'Family-friendly': 'Para toda la familia',
  'Fitness': 'Ejercicio', 'Food': 'Comida', 'Food & drink': 'Comida y bebida', 'Games': 'Juegos', 'Government': 'Gobierno local',
  'Holiday': 'Fiestas', 'Karaoke': 'Karaoke', 'Kids': 'Niños', 'Latin': 'Latino', 'Library': 'Biblioteca',
  'Market': 'Mercado', 'Monthly': 'Mensual', 'Music': 'Música', 'Radio': 'Radio', 'Sports': 'Deportes',
  'Talk': 'Charla', 'Theater': 'Teatro', 'Trivia': 'Trivia', 'Volunteer-run': 'Hecha por voluntarios',
  'Weekly': 'Semanal', 'Wellness': 'Bienestar',
};

export function tagText(x) {
  if (x && typeof x === 'object') return pick(x);
  return lang === 'es' ? (TAGS_ES[x] ?? x) : x;
}

export function pick(v) {
  if (v && typeof v === 'object') return v[lang] ?? v.en ?? v.es ?? '';
  return v ?? '';
}
