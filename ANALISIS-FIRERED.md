# Análisis FireRed — Pokémon Redondela

> Fecha: noche del 29→30 de diciembre de 2026.
> Motivo: Kino vio la iteración 3 y dijo "Mucho peor". Su captura (22:34) muestra la
> pantalla de combate rota: las cajas de PS tapan a los Pokémon (Rattata escondido
> detrás de la caja de Charmander), la arena aplastada en una franja fina y la página
> con huecos raros (oscuro arriba, blanco abajo). Orden: parar el ciclo de parches
> rápidos y hacer primero un análisis extenso de qué falta para parecerse al Pokémon
> Rojo Fuego de verdad — estética Y movimientos — y corregir errores.
>
> Referencia: Pokémon Rojo Fuego / Verde Hoja de GBA (pantalla 240×160, la estética de
> la captura de Vandal que envió Kino). Todo el arte debe ser original, dibujado en
> estilo FireRed. NUNCA copiar sprites/baldosas de Nintendo ni descargar assets con
> copyright.

## 0. La referencia FireRed, en concreto

### 0.1 Pantalla y mundo (overworld)
- Pantalla GBA: **240×160 píxeles = 15×10 baldosas de 16×16**. La cámara sigue al
  jugador con desplazamiento suave píxel a píxel; el jugador nunca salta de baldosa.
- Velocidad: **caminar = 16 fotogramas por baldosa (~267 ms)**; **correr = 8 fotogramas
  (~133 ms)** manteniendo B (con las Zapatillas Correr, que en Rojo Fuego se consiguen
  al principio). Andar en nuestro juego: 165 ms/baldosa — entre caminar y correr.
- Ciclo de caminar: **2 fotogramas** (pie izquierdo / pie derecho) ligados al paso;
  en reposo, fotograma neutro. Al pulsar una dirección nueva, el personaje **primero
  gira en el sitio** (sin moverse); si se mantiene pulsado, empieza a caminar.
- NPCs: unos quietos, otros **deambulan** (pasos aleatorios con pausas). Al hablarles,
  **giran para mirar al jugador** y aparece **"!"** sobre su cabeza ~0,5 s antes del
  diálogo. El "!" NO es permanente.
- Hierba alta: al entrar, **las briznas se agitan**; encuentro con **destello de
  pantalla + melodía de encuentro** y transición antes del combate.
- Sin HUD sobre el mapa: en Rojo Fuego no hay píldoras de nombre/medallas encima del
  mundo. El diálogo es una caja blanca abajo con texto negro, efecto máquina de
  escribir y sonido "blip" por carácter, flecha ▼ parpadeante.

### 0.2 Combate
- **Toda la escena es la misma pantalla 240×160**: cielo arriba, campo de hierba
  abajo, **dos plataformas redondas** (enemigo arriba a la derecha, jugador abajo a
  la izquierda). Los sprites de combate son **64×64** (el del jugador, de espaldas).
- **Caja de PS enemiga arriba a la izquierda; caja de PS del jugador abajo a la
  derecha, justo encima de la caja de mensaje.** Cajas blancas con esquina inferior
  en diagonal, borde negro fino, nombre en negro, "Nv." y nivel, barra de PS
  (verde >56 %, amarilla 20–56 %, roja <21 %), etiqueta "PS" amarilla sobre fondo
  oscuro. La caja del jugador añade **números PS (20/20)** y **barra EXP** azul.
- Abajo: **caja de mensaje azul oscuro** (izquierda, ~60 % del ancho) + **caja de
  comandos blanca** (derecha, 2×2: LUCHAR / MOCHILA / POKÉMON / HUIR, texto negro y
  cursor ▶ rojo). La caja de mensaje **se superpone al campo de batalla** (tapa la
  parte baja de la arena), no es una franja separada debajo.
- Intro: **destello**, el enemigo entra deslizándose (o el entrenador lanza la
  Poké Ball), "¡Un X salvaje apareció!", el jugador lanza su Poké Ball (arco +
  destello), "¡Adelante, Y!".
- Ataque: **embestida** hacia el enemigo + **destello** en el golpeado + **drenaje
  animado de la barra de PS con los números bajando y sonido de "tic"**; "¡Es muy
  eficaz!" si procede. Al debilitarse: el sprite **se hunde y se desvanece** con un
  grito descendente.
- Captura: la Ball vuela, cae, **se agita 3 veces con clics**, melodía de éxito.
- Sonido: melodías chiptune en bucle (mundo y combate) + efectos. Fuente: fuente
  píxel propia de Game Freak, texto blanco con sombra negra en los mensajes.

### 0.3 Título
- Logo POKÉMON amarillo con contorno azul sobre cielo rojo/naranja, mascota
  (Charizard) y "PULSA START" parpadeante.

---

## A. ERRORES (bugs) — corregir primero, en este orden

### A1. La pantalla de combate solapa las cajas de PS con los sprites [CRÍTICO — visto por Kino]
- **Qué hay ahora:** el canvas de combate es de **320×156** (`index.html`, `tokens.js`)
  pero la arena donde se muestra tiene proporción ~2,3:1 en el móvil. El CSS usa
  `object-fit: contain`, así que el canvas se encoge y queda centrado con bandas.
  Las cajas de PS son **HTML posicionadas en coordenadas de la arena**
  (`.enemy-hud { top:8px; left:8px }`, `.player-hud { bottom:8px; right:8px }`),
  NO en coordenadas del canvas. Cuando el canvas se encoge, las cajas se quedan en
  las esquinas de la arena y caen encima de los sprites.
- **Qué hace FireRed:** todo el combate vive en **una sola pantalla 240×160**; las
  cajas de PS están fijas en coordenadas de esa pantalla, encima de la escena, y
  nunca se mueven respecto a los sprites.
- **Qué cambiar:** unificar el combate a **240×160** (mismo canvas que el mundo);
  la pantalla de combate es la `game-screen` completa 3:2; el canvas la llena al
  100 % sin `object-fit`; las cajas de PS se posicionan en **% de la pantalla 3:2**
  (o se dibujan dentro del canvas). La caja de mensaje/comandos pasa a ser un
  **overlay absoluto abajo** que se superpone a la parte baja de la arena, como en
  FireRed, en vez de una franja flex separada.
- **Impacto:** elimina el solape. Es el error que Kino ve en su captura.

### A2. La arena de combate queda aplastada en una franja fina [CRÍTICO — visto por Kino]
- **Qué hay ahora:** `.battle-screen` es `flex-column` con `.battle-arena { flex:1 }`
  + `.battle-panel { min-height:92px }`. En un móvil (pantalla 3:2 de ~390×260 px),
  el panel se come ~92 px y la arena queda en ~390×168 px (proporción 2,3:1). El
  canvas 320×156 (2,05:1) no encaja: se encoge y deja bandas. Además el fondo
  degradado CSS de la arena se ve en las bandas, y la escena parece una tira.
- **Qué hace FireRed:** la arena ES toda la pantalla; el panel de texto/comandos
  vive **dentro** de la pantalla, tapando su parte inferior.
- **Qué cambiar:** lo mismo que A1 — panel en overlay absoluto, arena = pantalla
  completa 240×160. El panel mide ~30–35 % de la altura de la pantalla.
- **Impacto:** la arena deja de ser una tira; los sprites recuperan su tamaño.

### A3. La página no encaja en el móvil: huecos oscuros arriba y abajo [visto por Kino]
- **Qué hay ahora:** `.console-shell { height:auto; max-height:100dvh }` y
  `body { display:flex; align-items:center; justify-content:center }`. En un móvil
  alto, la consola mide ~440 px de alto en un viewport de ~844 px y queda centrada:
  quedan ~200 px de fondo oscuro arriba y abajo. En la captura de las 22:34 se ve
  la banda oscura superior y el blanco de Safari abajo. (En la iteración 2 no se
  notaba porque la pantalla con bandas negras era más alta y la consola llenaba más.)
- **Qué hace FireRed:** no aplica (es la carcasa de nuestra app), pero una consola
  de juego en el móvil debe llenar la pantalla.
- **Qué cambiar:** en pantallas pequeñas, `.console-shell { height:100dvh;
  max-height:none; border-radius:0 }`; repartir el espacio: cabecera fija, pantalla
  3:2, y el `controls-deck` con `flex:1` para que la cruceta y los botones respiren
  y no queden huecos oscuros.
- **Impacto:** la página deja de parecer una isla en medio de la nada.

### A4. El canvas de combate y el del mundo tienen resoluciones distintas
- **Qué hay ahora:** mundo 240×160, combate 320×156 (`tokens.js`). Dos geometrías
  distintas dentro de la misma pantalla 3:2. Los sprites de combate (64 px) se
  dibujan en un lienzo de 156 px de alto y luego se escalan a la arena.
- **Qué hace FireRed:** una única resolución, 240×160, para todo.
- **Qué cambiar:** `battleWidth: 240, battleHeight: 160`; redibujar la escena de
  combate en coordenadas 240×160 (cielo 0–64, campo 64–160, plataforma enemiga
  ~(178, 64), plataforma del jugador ~(58, 122), sprite enemigo 64 px en
  (152, 8), sprite del jugador 64 px en (16, 48)).
- **Impacto:** una sola geometría; desaparece el aplastamiento vertical.

### A5. El "!" del rival es permanente
- **Qué hay ahora:** `renderer.js` dibuja siempre un "!" amarillo encima del rival.
- **Qué hace FireRed:** el "!" aparece solo como reacción al hablar con un NPC
  (~0,5 s) y en entrenadores que te retan al verte.
- **Qué cambiar:** quitar el "!" permanente; al iniciar un diálogo con un NPC,
  mostrar "!" sobre su cabeza 600 ms antes de abrir la caja de texto.
- **Impacto:** deja de parecer un error de diseño; el rival deja de gritar siempre.

### A6. El sonido de choque existe pero nunca suena
- **Qué hay ahora:** `Audio.sfx.bump()` está definido en `audio.js` pero nadie lo
  llama. `tryStartStep` (`game.js`) devuelve sin más cuando la baldosa no es
  paseable.
- **Qué hace FireRed:** al chocar con un árbol/muro suena un "bump" y el personaje
  hace un pequeño retroceso.
- **Qué cambiar:** llamar a `bump()` al chocar + micro-retroceso visual de ~80 ms
  hacia la pared y vuelta.
- **Impacto:** el mundo deja de sentirse mudo al chocar.

### A7. La puerta del Centro Pokémon es inalcanzable
- **Qué hay ahora:** la Enfermera Joy está en (5,6) y la puerta `D` en (5,5). Para
  hablar con la puerta hay que estar en (5,6) mirando arriba, pero esa baldosa la
  ocupa la enfermera (los NPC bloquean el paso). La interacción con la puerta es
  código muerto; curar solo funciona hablando con la enfermera.
- **Qué hace FireRed:** la puerta del Centro es el acceso al edificio; la
  enfermera está detrás del mostrador.
- **Qué cambiar:** mover a la enfermera a (4,6) (baldosa de camino libre a la
  izquierda de la puerta) o hacer que la puerta responda también desde los lados.
  Verificar que la puerta siga siendo alcanzable tras el cambio (BFS).
- **Impacto:** pequeño; evita un camino muerto en el código y un posible
  "¿por qué no puedo entrar?" de Kino.

### A8. Al debilitarse, el Pokémon desaparece de golpe
- **Qué hay ahora:** `renderBattle` solo dibuja el sprite si `hp > 0`. Al llegar a
  0, el sprite se esfuma en un fotograma.
- **Qué hace FireRed:** el sprite se hunde hacia abajo y se desvanece con un grito
  descendente.
- **Qué cambiar:** animación de debilitamiento (ver C12): hundir + desvanecer
  ~600 ms antes del mensaje "se debilitó".
- **Impacto:** el momento más importante del combate deja de ser un parpadeo.

### A9. Sin transición al entrar en combate
- **Qué hay ahora:** `beginBattle` cambia de pantalla al instante; el mundo
  desaparece de golpe y aparece la arena.
- **Qué hace FireRed:** destello blanco + melodía de encuentro + transición antes
  de la escena de combate.
- **Qué cambiar:** overlay de destello (div de pantalla completa, opacidad
  animada) + jingle de encuentro, ~500 ms, antes de mostrar el combate.
- **Impacto:** el cambio de escena deja de ser un corte brusco.

### A10. La tasa de encuentros en hierba alta es el doble que en FireRed
- **Qué hay ahora:** 19 % por paso en hierba (`game.js`, `finishStep`).
- **Qué hace FireRed:** ~8–10 % por paso en las rutas iniciales.
- **Qué cambiar:** bajar a 10 % por paso.
- **Impacto:** menos interrupciones; caminar por la Alameda deja de ser un
  combate cada dos pasos.

### A11. Las cajas de PS son demasiado grandes y redondeadas
- **Qué hay ahora:** `.battle-hud { width:54%; border-radius:10px 2px }`. En una
  pantalla de 240 px, la caja enemiga ocupa 130 px de ancho y tapa medio cielo.
- **Qué hace FireRed:** cajas de ~100×28 px (enemiga) y ~104×36 px (jugador), con
  la esquina inferior en diagonal, borde negro fino, fondo blanco.
- **Qué cambiar:** con el rediseño A1, dimensionar las cajas en % equivalentes a
  100×28 / 104×36 en 240×160 y darles la esquina diagonal (clip-path).
- **Impacto:** las cajas dejan de comerse la escena.

---

## B. ESTÉTICA — qué le falta para leerse como Rojo Fuego

### B1. No hay fuente píxel [la mayor diferencia tipográfica]
- **Ahora:** `Trebuchet MS` / `Segoe UI` para la UI y `Courier New` para números.
  El texto se lee como una web moderna, no como un juego de GBA.
- **FireRed:** fuente píxel proporcional propia, texto blanco con sombra negra en
  los mensajes, negro sobre blanco en las cajas.
- **Cambiar:** fuente píxel de licencia abierta (VT323 para diálogos y mensajes,
  estilo GBA; Press Start 2P para etiquetas pequeñas) vía Google Fonts con
  `display=swap` y fallback al sistema si no hay red. Aplicar a `.dialogue-text`,
  `.battle-msg-box`, `.battle-hud`, menús y título.
- **Impacto:** alto — es lo primero que el ojo registra como "no es Pokémon".

### B2. Los personajes se ven borrosos, no pixelados [el motivo de "mucho peor"]
- **Ahora:** los personajes se dibujan en 32×32 y se reducen a 16×16 en el mapa
  con `imageSmoothingEnabled = true` (`renderer.js`: "downsampled to one tile with
  smoothing for a clean look"). El suavizado convierte el pixel art en una mancha
  borrosa: ojos, contornos y detalles se funden. Por eso la iteración 3 se veía
  PEOR que la 2 en el móvil de Kino, aunque el arte en sí tenía más detalle.
- **FireRed:** sprites nativos de 16×16, píxeles duros, sin suavizado. Cada
  personaje se lee por su silueta y sus 2–3 colores.
- **Cambiar:** dibujar los personajes como **pixel art nativo de 16×16** con el
  suavizado APAGADO. Dos vías: (a) reescribir `renderCharacter`/`renderDog` a
  16×16 nativo (4 direcciones × 3 fotogramas, 6 personajes); (b) renderizar el
  arte 32×32 y reducirlo a 16×16 con regla de bloque 2×2 (contorno manda, luego
  mayoría) sin suavizado. La (a) es más fiel; la (b) es más rápida. Verificar
  visualmente con una hoja de contacto de todos los personajes.
- **Impacto:** altísimo — es la queja principal de Kino ("parece de pocos píxeles",
  "falla todo el diseño de los personajes").

### B3. Paleta: demasiado saturada y oscura frente a FireRed
- **Ahora:** hierba `#78d050/#60c040`, camino `#f0d898`, cielo de combate
  `#58b0f8→#a8e0ff`. Colores vivos pero más oscuros y saturados que el original.
- **FireRed:** verdes más claros y apagados (hierba clara ~`#a8e878`, hierba
  media ~`#78c850`, con damero de 2 tonos), arena cálida y clara, cielo azul
  pálido con nubes blancas en escalones.
- **Cambiar:** aclarar la hierba base (subir luminosidad ~10–15 %), suavizar el
  damero (que sea sutil, no un tablero de ajedrez), cielo de combate más pálido.
- **Impacto:** medio — acerca el "aire" general al original sin tocar el dibujo.

### B4. Baldosas: demasiado ruido por baldosa
- **Ahora:** cada baldosa de hierba tiene damero + 3 manchas + 2 grupos de
  briznas + brillos + flores ocasionales (`drawGrassBase`). De cerca se lee como
  textura; de lejos (en el móvil) se lee como ruido. Los árboles son manchas
  redondas sin silueta clara; la fuente es un cuadrado azul con las esquinas
  recortadas.
- **FireRed:** baldosas limpias: 2 tonos de base + 2–3 briznas como mucho; árbol
  con copa redonda definida, tronco visible y sombra en el suelo; fuente redonda
  de piedra con surtidor central.
- **Cambiar:** simplificar la hierba (menos elementos por baldosa, más contraste
  entre los 2 tonos del damero), copa de árbol con media luna de luz arriba y
  sombra abajo, fuente con borde de piedra continuo y surtidor (ya existe, pero
  hay que verificar que no se lea como cuadrado).
- **Impacto:** medio — el mapa se lee limpio a distancia, como en GBA.

### B5. La escena de combate: plataformas planas y cielo genérico
- **Ahora:** plataformas = elipses planas de 3 tonos; cielo = degradado + nubes
  rectangulares + arcos de viaducto oscuros + copas de árbol con `arc()`.
- **FireRed:** plataformas = montículos redondos de hierba con borde de tierra y
  sombra elíptica debajo; cielo pálido con nubes en escalones de píxeles; el
  fondo es un paisaje sencillo, no un viaducto oscuro que compite con los sprites.
- **Cambiar:** con el rediseño A1/A4, rehacer la escena en 240×160: montículos
  con borde de tierra y sombra, nubes en escalones, viaducto más claro y bajo
  (o sustituido por una línea de árboles lejana).
- **Impacto:** medio.

### B6. Caja de mensaje y menú de combate: colores de Pokémon GO, no de FireRed
- **Ahora:** mensaje en degradado azul verdoso (`#285c78→#1e4860`) con borde
  blanco; botones LUCHAR/MOCHILA/POKÉMON/HUIR en rojo/amarillo/verde/azul.
- **FireRed:** mensaje en **azul oscuro** (`#20306a` aprox.) con borde blanco y
  línea interior clara; menú en **caja blanca, texto negro**, 2×2, con cursor ▶
  rojo en la opción elegida. Los botones de colores son de los juegos de DS/móvil,
  no de GBA.
- **Cambiar:** mensaje a azul oscuro FireRed; menú a caja blanca con texto negro
  y cursor rojo (en táctil, el botón pulsado se marca con el cursor).
- **Impacto:** medio-alto — el panel inferior es la mitad de la pantalla de
  combate.

### B7. Pantalla de título: logo genérico
- **Ahora:** texto "POKÉMON" en Trebuchet con sombra + banner rojo "REDONDELA" +
  silueta de viaducto CSS + mascotas flotando.
- **FireRed:** logo amarillo con contorno azul grueso y letras curvadas, mascota
  grande, cielo rojo/naranja, "PRESS START" parpadeante.
- **Cambiar:** logo con la fuente píxel en amarillo + contorno azul grueso
  (text-shadow múltiple), mascota más grande, "PULSA A / TOCA PARA EMPEZAR"
  parpadeante. Sin copiar el logo de Nintendo: letras en estilo propio.
- **Impacto:** bajo-medio (se ve 3 segundos por sesión, pero es la primera
  impresión).

### B8. Sprites de Pokémon en combate: correctos, con un matiz
- **Ahora:** arte 32×32 escalado ×2 = 64 px, nítido. El Pokémon del jugador se
  muestra **volteado horizontalmente** (es el sprite frontal espejado).
- **FireRed:** el Pokémon del jugador se ve **de espaldas** (arte trasero propio:
  se le ve la espalda, la cola y la nuca).
- **Cambiar:** mantener el espejo (es una aproximación razonable y barata); si hay
  tiempo, dibujar versiones traseras simples para los 3 iniciales (espalda +
  cola/llama). No es prioritario.
- **Impacto:** bajo.

### B9. Caja de diálogo del mundo: casi bien
- **Ahora:** crema con borde oscuro, texto en negrita, flecha ▼.
- **FireRed:** caja blanca con borde azul oscuro, texto negro, flecha ▼.
- **Cambiar:** con la fuente píxel (B1) y el efecto máquina de escribir (C15),
  la caja ya se leerá como FireRed. Ajustar el borde a azul oscuro.
- **Impacto:** bajo.

---

## C. MOVIMIENTO Y SENSACIÓN — qué le falta para *sentirse* Rojo Fuego

### C1. Caminar demasiado rápido
- **Ahora:** 165 ms por baldosa (`tokens.js: stepDurationMs`).
- **FireRed:** 267 ms por baldosa (16 fotogramas a 60 fps).
- **Cambiar:** caminar 250 ms, correr 125 ms. (Ver C4.)
- **Impacto:** alto — el ritmo es lo primero que se siente al moverse.

### C2. Sin giro en el sitio
- **Ahora:** pulsar una dirección nueva mueve al jugador inmediatamente en esa
  dirección (`tryStartStep`).
- **FireRed:** la primera pulsación solo gira al personaje; mantener pulsado
  empieza a caminar. Así se puede mirar un cartel o un NPC sin acercarse.
- **Cambiar:** si la dirección pulsada es distinta a la actual, girar y esperar
  ~140 ms; si sigue pulsada, empezar a caminar.
- **Impacto:** alto — es un gesto básico que todo jugador de Pokémon espera.

### C3. El ciclo de caminar no está ligado al paso
- **Ahora:** el fotograma de paso es `Math.floor(timeMs / 95) % 2 + 1`, un reloj
  independiente del paso. Los pies pueden quedar en el aire al terminar el paso.
- **FireRed:** fotograma 1 en la primera mitad del paso, fotograma 2 en la
  segunda, neutro en reposo.
- **Cambiar:** fotograma desde el progreso del paso (`t < 0,5 → 1; t ≥ 0,5 → 2;
  parado → 0`).
- **Impacto:** medio — el andar deja de verse "desincronizado".

### C4. Sin correr
- **Ahora:** el botón B no hace nada en el mundo. No hay zapatillas ni velocidad.
- **FireRed:** mantener B = correr al doble de velocidad (con Zapatillas Correr,
  que se consiguen al principio del juego).
- **Cambiar:** B mantenido durante el movimiento → pasos de 125 ms + ciclo de
  pasos más rápido (automático al ligarlo al progreso, C3). Dar las "Zapatillas"
  al empezar la partida (el Profesor las entrega con el inicial) para justificarlo.
- **Impacto:** alto — Kino recorrerá la Alameda muchas veces; sin correr se hace
  pesado.

### C5. Sin choque ni pasos
- **Ahora:** chocar no suena ni se ve (ver A6); caminar no suena.
- **FireRed:** "bump" al chocar + pasitos suaves al caminar.
- **Cambiar:** `bump()` + micro-retroceso al chocar; sonido de paso corto y
  suave en cada baldosa (volumen bajo).
- **Impacto:** medio — el mundo suena "vivo".

### C6. NPCs congelados
- **Ahora:** los 5 NPCs están siempre quietos en su baldosa, sin animación.
  (`renderer.js` los dibuja con fotograma 0.)
- **FireRed:** algunos NPCs deambulan (pasos aleatorios con pausas de 2–6 s),
  todos giran al mirar al jugador.
- **Cambiar:** deambulación para el Abuelo Manolo y Roscón (paso aleatorio a una
  baldosa paseable adyacente cada 2–6 s, con el mismo movimiento suave que el
  jugador); los demás quietos pero con leve balanceo en reposo. Al hablarles,
  giran hacia el jugador (ya existe) + "!" (A5).
- **Impacto:** medio-alto — la Alameda deja de parecer un diorama.

### C7. Hierba alta sin agitación ni aviso
- **Ahora:** la hierba se balancea por el tiempo, pero al pisarla no pasa nada
  visible; el encuentro llega de golpe al terminar el paso.
- **FireRed:** la hierba se agita al pisarla y el encuentro viene con destello.
- **Cambiar:** al entrar en hierba alta, agitar esa baldosa ~200 ms; luego el
  destello de encuentro (A9).
- **Impacto:** medio.

### C8. Intro de combate: no existe
- **Ahora:** la pantalla de combate aparece con el mensaje directamente.
- **FireRed:** destello → enemigo entra deslizándose (salvaje) o el entrenador
  lanza la Ball → "¡Un X salvaje apareció!" → el jugador lanza su Ball (arco y
  destello) → "¡Adelante, Y!".
- **Cambiar:** secuencia de intro en `beginBattle`: destello 150 ms → enemigo
  desliza desde la derecha ~400 ms → mensaje de aparición → Ball del jugador
  con arco ~500 ms + destello → sprite del jugador aparece → mensaje
  "¡Adelante, Y!". Reutilizar el `anim.pokeball` que ya existe para la captura.
- **Impacto:** alto — es el momento más cinematográfico del juego.

### C9. Drenaje de PS: la barra se mueve pero los números saltan
- **Ahora:** la barra tiene transición CSS (0,35 s) pero el texto `20/20` cambia
  de golpe (`renderBattleHud`).
- **FireRed:** barra y números bajan a la vez, con sonido de "tic" por cada
  punto.
- **Cambiar:** animar el número con un tween en JS (~400 ms, pasos de 1–2 PS)
  sincronizado con la barra + tic suave.
- **Impacto:** medio — el daño se *siente* en vez de leerse.

### C10. Embestida y golpe: existen pero son tímidos
- **Ahora:** embestida de 220 ms (desplazamiento de 12–14 px) + destello del
  golpeado 420 ms (`playMoveEvents`, `renderer.js`).
- **FireRed:** embestida + destello + pequeña sacudida de pantalla en golpes
  muy eficaces.
- **Cambiar:** mantener lo que hay; añadir sacudida de pantalla (~100 ms, 2 px)
  en golpes muy eficaces (×2) y un destello blanco de 80 ms en el impacto.
- **Impacto:** bajo-medio.

### C11. Música: no hay
- **Ahora:** solo efectos (blip, golpe, victoria...). No hay melodía de fondo.
- **FireRed:** melodía chiptune en bucle distinta para el mundo y para el combate.
- **Cambiar (opcional, si sobra tiempo):** bucle sencillo con Web Audio
  (onda cuadrada + triángulo, melodía original de 8 compases, tempo ~120 BPM)
  para el mundo y otro más rápido para el combate, con el botón de silencio
  existente. Es el cambio con más riesgo de sonar mal: si la melodía no queda
  bien, mejor no ponerla.
- **Impacto:** alto si queda bien; negativo si queda mal. Hacerlo al final.

### C12. Texto instantáneo
- **Ahora:** el diálogo y los mensajes de combate aparecen completos de golpe
  (`showDialogue`, `setBattlePanelView`).
- **FireRed:** máquina de escribir (~1 carácter cada 2 fotogramas) con "blip"
  cada 2 caracteres; pulsar A completa la línea al instante.
- **Cambiar:** efecto máquina de escribir en la caja de diálogo y en la caja de
  mensaje de combate; A durante el tecleo = completar; A después = avanzar.
- **Impacto:** alto — es la textura sonora y visual de todo el texto del juego.

### C13. La cámara está bien, no tocar
- **Ahora:** la cámara sigue la posición visual interpolada y se limita a los
  bordes del mapa. Correcto y suave.
- **FireRed:** igual.
- **Cambiar:** nada.

---

## Orden de implementación (lo que se hizo esta noche)

1. **Errores A1–A4, A11** (pantalla de combate 240×160, panel en overlay, página
   que encaja en el móvil) — sin esto nada de lo demás se ve bien.
2. **A5, A6, A7, A9, A10** (detalles de errores y transiciones).
3. **Movimiento C1–C4** (velocidad, giro, ciclo ligado al paso, correr con B).
4. **C5–C9, C12** (choque, pasos, NPCs que deambulan, "!", hierba, intro de
   combate, drenaje de PS con números, máquina de escribir).
5. **C10, A8** (sacudida, debilitamiento).
6. **Estética B1–B6** (fuente píxel, personajes 16×16 nativos, paleta, baldosas,
   escena de combate, menú blanco) hasta donde llegue la noche.
7. **C11 (música)** solo si todo lo anterior está verificado y queda tiempo.

## Verificación
- `node --check` en los 10 scripts tras cada cambio.
- BFS de alcanzabilidad desde el spawn (281 baldosas, 5 NPCs, puerta, cartel,
  fuente) + harness de lógica (daño, KO, EXP, captura, orden por velocidad,
  IA enemiga, guardado).
- Renderizado de fotogramas con canvas simulado + inspección visual en PNG:
  la pantalla de combate DEBE comprobarse visualmente (las cajas no pueden tapar
  a los sprites) en móvil (390×844) y escritorio.
- La pantalla de título y la de selección, comprobar que no se rompen con la
  fuente nueva.

---

## Estado de la implementación (noche 29→30 dic 2026)

Hecho, en el orden A → C → B (sin commit ni push; lo sube el padre por la mañana):

- **A1** — Pantalla de combate reconstruida: canvas 240×160 que llena toda la pantalla 3:2 (`object-fit: fill`, sin letterbox); panel como overlay absoluto del 33% inferior; HUDs en % de la pantalla (enemigo arriba-izquierda, jugador abajo-derecha por encima del panel). Verificado visualmente en PNG: ninguna caja tapa a los sprites.
- **A2** — Arena ya no aplastada: la arena es toda la pantalla; la plataforma y el sprite del jugador subieron (plataforma y≈100, sprite y 38–102) para quedar por encima del panel.
- **A3** — En móvil el shell llena el viewport (`height: 100dvh` ≤559 px) y el deck de controles absorbe el espacio sobrante: sin huecos oscuros/blancos arriba/abajo.
- **A7** — Puerta del Centro Pokémon accesible: la enfermera Joy se movió de (5,6) a (4,6). BFS lo confirma.
- **C1–C13** — Giro al pulsar (140 ms), correr con B (125 ms/paso), fotogramas de paso ligados al progreso, sonido de paso y de choque con retroceso, NPCs abuelo y Roscón deambulando, "!" solo al hablar (420 ms + ding), hierba que se agita, flash de encuentro + tasa 10%, intro de combate (enemigo desliza, bola del jugador en arco, "¡Adelante, X!"), PS con números que drenan con tic, typewriter con A-para-completar, desmayo (hundimiento + desvanecimiento + grito descendente), sacudida en súper-eficaz.
- **B1/B2/B3/B4/B5/B6/B7** — Sprites de personaje en 16×16 nativos (downsample 2×2: mayoría ≥3 o píxel más oscuro, sin suavizado); fuentes pixel VT323 (diálogos, mensajes, HUD) y Press Start 2P (logo); paleta aclarada (hierba y cielo); menú de combate estilo FireRed (caja blanca, texto negro, ▶ rojo); fuente de la pantalla de título cambiada (comprobar en el móvil que el logo cabe).

Pendiente:
- **C11 Música** — bucle chiptune por Web Audio. No se hizo: es la última prioridad y no se puede verificar cómo suena sin escucharlo; un bucle malo empeoraría el juego. Queda para una sesión con prueba real.
- **Verificación en el móvil real** — el layout de combate (HUDs y panel en %) y el shell a 100dvh están verificados por lógica CSS y por render del canvas, pero NO con un navegador real en el teléfono de Kino (este agente no tiene navegador). Que Kino abra https://pokemon-redondela.vercel.app/ tras el push y confirme: (1) las cajas de PS no tapan a los Pokémon, (2) la página encaja sin huecos, (3) el logo "POKÉMON" cabe en la pantalla de título.
