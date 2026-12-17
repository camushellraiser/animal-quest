# Animal Quest · Reino animal
Explorador bilingüe para prelectores (iPhone, iPad y escritorio). HTML, CSS y JavaScript estáticos. Sin cuentas, backend, telemetría, puntuación ni progreso persistente.
## Desarrollo
Abrir con un servidor HTTP, por ejemplo `python3 -m http.server 8000`. Publicar en GitHub Pages desde main, raíz /.
## Medios
Las 250 fotografías se encuentran en `media/photos/` WebP; las 58 grabaciones disponibles están en `media/sounds/` MP3. `media.js` registra el origen, autoría, licencia y modificaciones de cada recurso. La mayoría proviene de Wikimedia Commons, con audios de fuentes reutilizables. Solo se ofrecen grabaciones que existen localmente. La pronunciación de nombres y preguntas se solicita al tocar los botones, usando las voces del dispositivo; no hay reproducción automática. Se conserva un símbolo de respaldo cuando la imagen no está disponible.
## Actividades
Explorar por grupo, hábitat y colecciones, incluyendo México (especies presentes o visitantes, no exclusivamente endémicas) y los nuevos animales, búsqueda visual con autocompletado bilingüe desde Inicio y Explorar, mapa local de Natural Earth (dominio público) con ejemplos no exhaustivos de presencia por continente y país, fichas, sorpresa, sonidos, memorama con nombres bilingües, rompecabezas de cuatro piezas, clasificación visual, reconocimiento en español e inglés, dieta, hábitat y movimiento. Las categorías educativas simplifican la diversidad biológica.

## Versión 7: juego para prelectores
16 actividades: las 10 anteriores y crías, comparación de tamaños, huellas ilustrativas, sombras, detective de patrones y llevar al animal a su hogar. Las preguntas auditivas pronuncian solo el nombre o reproducen el sonido real. Cada selección ofrece el nombre bilingüe, pronunciación por voz del dispositivo, señales visuales y efectos opcionales. Tres niveles modifican opciones, parejas y piezas; el juego del animal diferente necesita al menos tres opciones. Las tres rondas de una partida son transitorias y no se persisten. Los archivos de crías se atribuyen en game-media.js; los recortes proceden de fotos existentes y las huellas son ilustraciones originales simplificadas.
