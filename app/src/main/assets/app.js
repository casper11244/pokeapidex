const view = document.querySelector("#view"),
  msg = document.querySelector("#msg");
const tabs = ["Explorar", "Favoritos", "Historial", "Comparar", "Habilidades"];
const regions = [
  "Todas las regiones",
  "Kanto",
  "Johto",
  "Hoenn",
  "Sinnoh",
  "Teselia",
  "Kalos",
  "Alola",
  "Galar",
  "Hisui",
  "Paldea",
];
const limits = [0, 151, 251, 386, 493, 649, 721, 809, 898, 905, 1025];
const palette = {
  Normal: "#adb3b9",
  Fuego: "#ff854a",
  Agua: "#57acff",
  Planta: "#76d476",
  Eléctrico: "#ffdb48",
  Hielo: "#81e4eb",
  Lucha: "#fa746a",
  Veneno: "#d88ceb",
  Tierra: "#e8b071",
  Volador: "#a8c6ff",
  Psíquico: "#ff80ac",
  Bicho: "#badb49",
  Roca: "#d3c078",
  Fantasma: "#ad96e3",
  Dragón: "#9189ff",
  Siniestro: "#a59594",
  Acero: "#b0c9d4",
  Hada: "#ffb5df",
};
function badges(id) {
  return catalog[id].types
    .map((type) => `<em style="background:${palette[type]}">${type}</em>`)
    .join("");
}
const types = {
  normal: "Normal",
  fire: "Fuego",
  water: "Agua",
  grass: "Planta",
  electric: "Eléctrico",
  ice: "Hielo",
  fighting: "Lucha",
  poison: "Veneno",
  ground: "Tierra",
  flying: "Volador",
  psychic: "Psíquico",
  bug: "Bicho",
  rock: "Roca",
  ghost: "Fantasma",
  dragon: "Dragón",
  dark: "Siniestro",
  steel: "Acero",
  fairy: "Hada",
};
const rows = (mode, id = 0) => JSON.parse(Device.rows(mode, +id));
const local = (id) => rows("detail", id)[0];
const art = (id) =>
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/" +
  id +
  ".png";
const number = (id) => "#" + String(id).padStart(3, "0");
const title = (id) => catalog[id].name;
const date = (t) => new Date(+t).toLocaleString("es-MX");
let tab = 0,
  region = 0,
  onlySaved = false,
  current = 0,
  version = 0,
  busy = false,
  selectedType = "";
function go(n) {
  stopCry();
  version++;
  busy = false;
  current = 0;
  tab = n;
  msg.textContent = "";
  scrollTo(0, 0);
  document.querySelector("nav").innerHTML = tabs
    .map(
      (t, i) =>
        `<button class="${i === tab ? "active" : ""}" onclick="go(${i})"><b>${["◉", "★", "◷", "⇄", "✦"][i]}</b>${t}</button>`,
    )
    .join("");
  if (tab === 4) return abilityIndex();
  const saved = rows("saved");
  let ids = saved.filter((p) => +p.favorito).map((p) => +p.id);
  if (tab === 2) {
    const history = rows("history");
    view.innerHTML =
      "<h2>Últimas consultas</h2>" +
      history
        .map(
          (p) =>
            `<button class="wide" onclick="lookup(${p.id})">${title(p.id)} · ${date(p.fecha)}</button>`,
        )
        .join("") +
      (history.length
        ? '<button class="red wide" onclick="Device.clear();go(2)">Limpiar historial</button>'
        : "Historial vacío.");
    return;
  }
  if (tab === 3) return compare(saved);
  let top = `<h2>Favoritos · ${ids.length}</h2>`;
  if (tab === 0) {
    const stored = new Set(saved.map((p) => +p.id));
    ids = names
      .map((_, i) => i)
      .filter(
        (i) =>
          i &&
          (!region || (i > limits[region - 1] && i <= limits[region])) &&
          (!selectedType || catalog[i].types.includes(selectedType)) &&
          (!onlySaved || stored.has(i)),
      );
    top = `<div class="expedition"><div><small>REGISTRO DE CAMPO</small><h1>Pokédex nacional</h1><progress value="${saved.length}" max="1025"></progress><b>${saved.length} / 1025</b></div><button onclick="randomPick()">⚄ Aleatorio</button></div>
<form onsubmit="event.preventDefault();search(this.elements.q.value)"><input name="q" placeholder="Buscar por nombre o número" aria-label="Buscar Pokémon" required><button class="dark">Buscar</button></form>
<div class="row"><select aria-label="Región" onchange="region=+this.value;go(0)">${regions.map((r, i) => `<option value="${i}" ${region === i ? "selected" : ""}>${i ? r : "Región"}</option>`).join("")}</select><select aria-label="Tipo" onchange="selectedType=this.value;go(0)"><option value="">Tipo</option>${Object.values(
      types,
    )
      .sort()
      .map(
        (t) => `<option ${selectedType === t ? "selected" : ""}>${t}</option>`,
      )
      .join(
        "",
      )}</select><button class="${onlySaved ? "dark" : ""}" onclick="onlySaved=!onlySaved;go(0)">Guardados</button></div>
<h2>${regions[region]} <span>· ${ids.length}</span></h2>`;
  }

  view.innerHTML = top + '<div class="grid"></div><div id="more"></div>';
  if (!ids.length)
    view.innerHTML += "<p>No hay coincidencias en esta selección.</p>";
  const connected = Device.online();
  function append(from) {
    for (const id of ids.slice(from, from + 20)) {
      const p = storedIds.has(id) ? local(id) : null;
      document
        .querySelector(".grid")
        .insertAdjacentHTML(
          "beforeend",
          `<button class="card" style="--tone:${palette[catalog[id].types[0]]}" onclick="lookup(${id})"><small>${number(id)} ${+p?.favorito ? "★" : p ? "✓" : ""}</small><img loading="lazy" alt="" ${p || connected ? `src="${p?.imagen || art(id)}"` : ""} onerror="this.style.visibility='hidden'"><b>${title(id)}</b><div>${badges(id)}</div></button>`,
        );
    }
    const more = document.querySelector("#more");
    more.innerHTML =
      from + 20 < ids.length ? '<button class="wide">Ver más</button>' : "";
    more.onclick = () => append(from + 20);
  }
  const storedIds = new Set(saved.map((p) => +p.id));
  append(0);
}
function normalize(input) {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/[.’']/g, "")
    .replace(/[: ]+/g, "-");
}
const aliases = catalog.map((p) => (p ? normalize(p.name) : ""));
function search(input) {
  const key = normalize(input);
  const id = /^\d+$/.test(key)
    ? Number(key)
    : names.findIndex((name, i) => name === key || aliases[i] === key);
  if (id < 1 || id > 1025)
    return (msg.textContent =
      "Escribe una especie de las generaciones I a IX o un número del 1 al 1025.");
  lookup(id);
}
function randomPick() {
  if (busy) return;
  const saved = rows("saved");
  lookup(
    !Device.online() && saved.length
      ? +saved[Math.floor(Math.random() * saved.length)].id
      : 1 + Math.floor(Math.random() * 1025),
  );
}
async function imageData(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error();
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw Error();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
async function lookup(id) {
  if (busy) return;
  busy = true;
  const request = ++version;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    let p = local(id);
    const source = p ? "SQLite" : "PokeAPI";
    if (!p) {
      if (!Device.online())
        return (msg.textContent =
          "No existe información local de este Pokémon. Sin conexión.");
      msg.textContent = "Consultando " + title(id) + "…";
      const response = await fetch(
        "https://pokeapi.co/api/v2/pokemon/" + id + "/",
        { signal: controller.signal },
      );
      if (response.status === 404)
        return (msg.textContent = "PokeAPI no encontró este Pokémon.");
      if (!response.ok) throw Error();
      const data = await response.json();
      if (data.id !== id) throw Error();
      const imagen = await imageData(art(id), controller.signal).catch(() =>
        imageData(data.sprites.front_default, controller.signal),
      );
      if (request !== version) return;
      const labels = data.types.map((t) => types[t.type.name]);
      const record = {
        id,
        nombre: names[id],
        imagen,
        tipo1: labels[0],
        tipo2: labels[1] || "",
        peso: data.weight / 10,
        altura: data.height / 10,
        exp: data.base_experience ?? -1,
      };
      if (!Device.save(JSON.stringify(record)))
        return (msg.textContent = "No se pudo guardar la ficha en SQLite.");
      p = local(id);
    }
    Device.visit(id);
    detail(p, source);
  } catch (error) {
    if (request === version)
      msg.textContent = Device.online()
        ? "No se pudo obtener la ficha o su imagen. Intenta otra vez."
        : "Sin conexión. Consulta los guardados.";
  } finally {
    clearTimeout(timer);
    if (request === version) busy = false;
  }
}
const statLabels = [
  "PS",
  "Ataque",
  "Defensa",
  "At. especial",
  "Def. especial",
  "Velocidad",
];
const releases = [
  [151, "Rojo y Verde", "Game Boy"],
  [251, "Oro y Plata", "Game Boy Color"],
  [386, "Rubí y Zafiro", "Game Boy Advance"],
  [493, "Diamante y Perla", "Nintendo DS"],
  [649, "Negro y Blanco", "Nintendo DS"],
  [721, "X e Y", "Nintendo 3DS"],
  [802, "Sol y Luna", "Nintendo 3DS"],
  [807, "Ultrasol y Ultraluna", "Nintendo 3DS"],
  [809, "Pokémon GO", "Móvil"],
  [890, "Espada y Escudo", "Nintendo Switch"],
  [892, "La isla de la armadura", "Nintendo Switch"],
  [893, "Espada y Escudo · evento", "Nintendo Switch"],
  [898, "Las nieves de la corona", "Nintendo Switch"],
  [905, "Leyendas Pokémon: Arceus", "Nintendo Switch"],
  [1010, "Escarlata y Púrpura", "Nintendo Switch"],
  [1017, "La máscara turquesa", "Nintendo Switch"],
  [1024, "El disco índigo", "Nintendo Switch"],
  [1025, "El tesoro oculto del Área Cero · Epílogo", "Nintendo Switch"],
];
function debut(id) {
  const [, game, system] = releases.find(([last]) => id <= last);
  return [game, system];
}
const notes = {
  13: "Su aguijón es pequeño pero venenoso. El intenso color de su cuerpo sirve de aviso a los depredadores.",
  14: "Permanece casi inmóvil entre las ramas mientras su cuerpo cambia bajo la cubierta rígida.",
  15: "Defiende su territorio en grupo y ataca con los aguijones de las patas y del abdomen.",
  16: "En la hierba alta levanta una nube de polvo con las alas para hacer salir a los insectos.",
  17: "Vigila una extensa zona desde el aire y protege con firmeza los límites de su territorio.",
  18: "Sus amplias alas levantan fuertes corrientes de aire. Desde lo alto localiza presas diminutas.",
  19: "Sus incisivos crecen sin pausa. Los mantiene a raya royendo cuanto encuentra en su camino.",
  20: "Con sus patas traseras palmeadas atraviesa los ríos en busca de alimento.",
  21: "Sus alas cortas le exigen un aleteo constante. Su agudo grito alerta a la bandada.",
  22: "Con el cuello y el pico alargados captura presas tanto en tierra como bajo el agua.",
  23: "Se desliza entre la hierba en silencio y busca huevos en los nidos de las aves.",
  24: "Despliega el dibujo de su cuello para intimidar a su presa antes de rodearla con el cuerpo.",
  26: "Cuando acumula demasiada electricidad, usa la cola para descargar el exceso en el suelo.",
  27: "Excava madrigueras en zonas secas. Si siente peligro, se enrolla y protege el vientre.",
  28: "Se repliega en una bola de púas y aprovecha las pendientes para desplazarse rodando.",
  152: "La hoja de su cabeza le permite percibir la humedad y localizar un lugar cálido donde descansar.",
  155: "Cuando se asusta se encoge y enciende las llamas de su espalda para mantener a raya al rival.",
  158: "Sus mandíbulas son tan fuertes que hasta un mordisco juguetón puede resultar peligroso.",
  252: "Las diminutas estructuras de sus patas le permiten trepar por superficies verticales.",
  255: "Guarda una llama en su interior. Al abrazarlo se siente el calor que desprende su cuerpo.",
  258: "La aleta de su cabeza percibe las corrientes del agua y le permite orientarse en los ríos.",
  909: "Las escamas de su vientre captan el calor del entorno y lo transforman en energía de fuego.",
  912: "Cuida con esmero su cresta. El aceite que cubre sus plumas evita que el agua penetre en ellas.",
  1: "Desde que nace lleva en el lomo una semilla. Mientras Bulbasaur crece, la semilla se alimenta de sus reservas.",
  2: "El capullo de su espalda gana peso y sus patas se fortalecen para sostenerlo.",
  3: "Su gran flor capta la luz del sol. Por eso suele desplazarse en busca de lugares soleados.",
  4: "La llama de su cola acompaña a Charmander desde que nace. Su intensidad revela cómo se siente.",
  5: "Cuando se agita en combate, barre el terreno con la cola y se abre paso con las garras.",
  6: "Su aliento puede fundir la roca. En el bosque, una ráfaga de ese fuego puede provocar un incendio accidental.",
  7: "Al refugiarse en su caparazón, comprime el agua que luego dispara contra su rival.",
  8: "Las orejas y la cola le sirven de timón al nadar. En tierra se protege dentro del caparazón.",
  9: "Los dos cañones de su caparazón lanzan chorros a presión capaces de empujarlo hacia atrás.",
  10: "Sus pequeñas patas se adhieren a las hojas. Así puede trepar incluso por superficies casi verticales.",
  11: "Mientras se transforma, su cuerpo blando queda protegido por una cubierta tan rígida como una coraza.",
  12: "El polvo que recubre sus alas repele el agua y le permite volar bajo la lluvia.",
  25: "Sus mejillas almacenan electricidad. Cuando se reúne una multitud de Pikachu, sus descargas pueden desatar una tormenta.",
  94: "Se esconde en la sombra de su presa. Un escalofrío repentino puede delatar su presencia.",
  133: "Su inestable composición genética le permite adaptarse al entorno mediante evoluciones muy distintas.",
  143: "Después de llenar el estómago se duerme allí mismo, aunque esté en mitad del camino.",
  150: "Nació de experimentos genéticos con Mew. Su extraordinaria capacidad psíquica lo convierte en un rival formidable.",
  151: "Su ADN guarda información de muchas especies. Es tan escurridizo que apenas se deja ver.",
  257: "Las llamas brotan de sus muñecas al combatir. Cuanto más difícil es el rival, más intensamente arden.",
  448: "Percibe el aura de los seres vivos y puede detectar movimientos que quedan fuera de su campo de visión.",
  658: "Comprime el agua para formar estrellas afiladas que arroja con gran precisión.",
  778: "Oculta su cuerpo bajo una tela que imita la silueta de Pikachu para poder acercarse a los demás.",
  906: "Al frotarse las patas libera un aroma dulce que distrae a quienes lo rodean.",
  1025: "Prepara pequeños bocados venenosos. Quien los come puede quedar bajo su control y bailar a su antojo.",
};
function description(id) {
  if (notes[id]) return notes[id];
  const p = catalog[id];
  const primary = p.stats.indexOf(Math.max(...p.stats));
  const traits = [
    "resiste combates largos gracias a su reserva de puntos de salud",
    "destaca al atacar cuerpo a cuerpo",
    "sobresale al resistir impactos físicos",
    "destaca por la potencia de sus ataques especiales",
    "resiste especialmente bien los ataques especiales",
    "destaca por su rapidez",
  ];
  const lineage = p.previous ? "Evoluciona de " + title(p.previous) + ". " : "";
  return (
    lineage +
    p.name +
    " combina " +
    (p.types.length === 1 ? "el tipo " : "los tipos ") +
    p.types.join(" y ") +
    " con la habilidad " +
    p.abilities[0][0] +
    ". En combate " +
    traits[primary] +
    "."
  );
}
let activeCry = null;
function stopCry() {
  if (!activeCry) return;
  activeCry.pause();
  activeCry.removeAttribute("src");
  activeCry.load();
  activeCry = null;
}

async function playCall(id) {
  const button = document.querySelector("#cry");
  const status = document.querySelector("#audioStatus");
  status.textContent = "";
  if (activeCry) {
    stopCry();
    button.textContent = "▶ Oír grito";
    return;
  }
  const audio = new Audio(
    "https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/" +
      id +
      ".ogg",
  );
  activeCry = audio;
  button.textContent = "■ Cargando";
  function finish(message = "") {
    if (audio !== activeCry) return;
    activeCry = null;
    button.textContent = "▶ Oír grito";
    status.textContent = message;
  }
  const failure = () =>
    finish(
      "Audio de PokeAPI no disponible. Comprueba la conexión y vuelve a intentar.",
    );
  audio.onended = () => finish();
  audio.onerror = failure;
  audio.onplaying = () => {
    if (activeCry === audio) button.textContent = "■ Detener";
  };
  try {
    await audio.play();
  } catch {
    failure();
  }
}

function abilityCard(name, hidden) {
  return `<article><b>${name}</b>${hidden ? "<small>Oculta</small>" : ""}<p>${effects[name]}</p></article>`;
}

function abilityIndex() {
  const names = Object.keys(effects).sort((a, b) => a.localeCompare(b, "es"));
  view.innerHTML = `<h2>Habilidades · ${names.length}</h2>
   <input id="skillSearch" type="search" placeholder="Buscar habilidad o efecto" aria-label="Buscar habilidad o efecto">
   <div class="skills"></div>`;
  const input = document.querySelector("#skillSearch");
  const results = view.querySelector(".skills");
  function filter() {
    const key = normalize(input.value);
    results.innerHTML =
      names
        .filter((name) => normalize(name + " " + effects[name]).includes(key))
        .map((name) => abilityCard(name, false))
        .join("") || "<p>Sin coincidencias.</p>";
  }
  input.oninput = filter;
  filter();
}
function detail(p, source) {
  stopCry();
  current = +p.id;
  msg.textContent = "";
  scrollTo(0, 0);
  const fav = +p.favorito;
  const info = catalog[current];
  const [game, system] = debut(current);
  view.innerHTML = `<button onclick="go(tab)">‹ ${tabs[tab]}</button>
<div class="panel entry" style="--tone:${palette[info.types[0]]}">
<div class="stage"><small>${number(current)} · ${source}</small><img class="hero" src="${p.imagen}" alt="${title(current)}"><button id="cry" onclick="playCall(current)">▶ Oír grito</button></div><div id="audioStatus" role="status"></div>
<h1>${title(current)}</h1>${badges(current)}
<h3>${info.category}</h3><div class="row"><button class="red" id="star">${fav ? "★ Quitar favorito" : "☆ Añadir favorito"}</button><button class="dark" id="send">Compartir</button></div>
<p class="story">${description(current)}</p>
<div class="origin"><small>DEBUT · ${system}</small><br>${game}</div>
<h3>Habilidades</h3>
<div class="skills">${info.abilities.map(([name, hidden]) => abilityCard(name, hidden)).join("")}</div>
<section>Peso<b>${p.peso} kg</b></section><section>Altura<b>${p.altura} m</b></section><section>Experiencia base<b>${+p.exp < 0 ? "Sin dato" : p.exp}</b></section>
<h3>Estadísticas base</h3>
${info.stats.map((value, i) => `<div class="stat">${statLabels[i]}<progress value="${value}" max="255"></progress><b>${value}</b></div>`).join("")}
${fav ? `<p>★ ${date(p.marca)} · ${p.bateria == null ? "Batería desconocida" : p.bateria + "% de batería"}</p>` : ""}</div>
<button class="wide" onclick="go(tab)">Volver a ${tabs[tab]}</button>`;
  document.querySelector("#star").onclick = () => {
    Device.mark(current, !fav);
    detail(local(current), "SQLite");
  };
  document.querySelector("#send").onclick = () =>
    Device.share(
      [
        number(current),
        title(current),
        p.tipo1,
        p.tipo2,
        p.peso + " kg",
        p.altura + " m",
      ]
        .filter(Boolean)
        .join(" · "),
    );
}
function compare(saved) {
  view.innerHTML = "<h2>Comparar guardados</h2>";
  if (saved.length < 2) {
    view.innerHTML += "Consulta dos especies diferentes para compararlas.";
    return;
  }
  const options = saved
    .map((p) => `<option value="${p.id}">${title(p.id)}</option>`)
    .join("");
  view.innerHTML += `<div class="row"><select>${options}</select><select>${options}</select></div><div id="results"></div>`;
  const [left, right] = view.querySelectorAll("select");
  right.selectedIndex = 1;
  function update() {
    const a = local(left.value),
      b = local(right.value);
    const results = document.querySelector("#results");
    if (a.id === b.id)
      return (results.textContent = "Elige dos especies distintas.");
    results.innerHTML = `<div class="row"><img class="hero" src="${a.imagen}"><img class="hero" src="${b.imagen}"></div>`;
    for (const [key, label, unit] of [
      ["peso", "Peso", " kg"],
      ["altura", "Altura", " m"],
      ["exp", "Experiencia base", ""],
    ]) {
      const x = +a[key],
        y = +b[key];
      const winner =
        Math.min(x, y) < 0
          ? "Datos incompletos"
          : x === y
            ? "Empate"
            : title(x > y ? a.id : b.id);
      results.innerHTML += `<div class="panel"><b>${label}</b><section>${x < 0 ? "—" : x + unit}<strong>${winner}</strong>${y < 0 ? "—" : y + unit}</section></div>`;
    }
  }
  left.onchange = right.onchange = update;
  update();
}
function backPage() {
  if (!current && !tab && !busy) return false;
  go(current ? tab : 0);
  return true;
}
go(0);
