const view = document.querySelector("#view"),
  msg = document.querySelector("#msg");
const tabs = ["Explorar", "Favoritos", "Historial", "Comparar"];
const regions = [
  "Todas las regiones",
  "Kanto",
  "Johto",
  "Hoenn",
  "Sinnoh",
  "Teselia",
  "Kalos",
  "Alola",
];
const limits = [0, 151, 251, 386, 493, 649, 721, 809];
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
const title = (id) => names[id][0].toUpperCase() + names[id].slice(1);
const date = (t) => new Date(+t).toLocaleString("es-MX");
let tab = 0,
  region = 0,
  onlySaved = false,
  current = 0,
  version = 0,
  busy = false,
  offset = 0;
function go(n) {
  version++;
  busy = false;
  current = 0;
  tab = n;
  msg.textContent = "";
  scrollTo(0, 0);
  document.querySelector("nav").innerHTML = tabs
    .map(
      (t, i) =>
        `<button class="${i === tab ? "active" : ""}" onclick="go(${i})"><b>${["◉", "★", "◷", "⇄"][i]}</b>${t}</button>`,
    )
    .join("");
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
          (!onlySaved || stored.has(i)),
      );
    top = `<form onsubmit="event.preventDefault();search(this.elements.q.value)"><input name="q" placeholder="Nombre o número" aria-label="Buscar Pokémon" required><button class="dark">Buscar</button></form>
<div class="row"><select onchange="region=+this.value;offset=0;go(0)">${regions.map((r, i) => `<option value="${i}" ${region === i ? "selected" : ""}>${r}</option>`).join("")}</select><button class="${onlySaved ? "dark" : ""}" onclick="onlySaved=!onlySaved;offset=0;go(0)">Guardados · ${saved.length}</button></div>
<button class="red wide" onclick="randomPick()">⚄  Aleatorio · toca o sacude</button><h2>Pokédex nacional · ${ids.length}</h2>`;
  }
  const start = tab ? 0 : offset;
  view.innerHTML = top + '<div class="grid"></div><div id="more"></div>';
  if (!ids.length)
    view.innerHTML += "<p>Aquí aparecerán tus Pokémon cuando los guardes.</p>";
  const connected = Device.online();
  function append(from) {
    for (const id of ids.slice(from, from + 20)) {
      const p = storedIds.has(id) ? local(id) : null;
      document
        .querySelector(".grid")
        .insertAdjacentHTML(
          "beforeend",
          `<button class="card" onclick="lookup(${id})"><small>${number(id)} ${+p?.favorito ? "★" : p ? "✓" : ""}</small><img loading="lazy" alt="" ${p || connected ? `src="${p?.imagen || art(id)}"` : ''} onerror="this.style.visibility='hidden'">${title(id)}</button>`,
        );
    }
    const more = document.querySelector("#more");
    more.innerHTML =
      from + 20 < ids.length ? '<button class="wide">Ver más</button>' : "";
    more.onclick = () => append(from + 20);
  }
  const storedIds = new Set(saved.map((p) => +p.id));
  append(start);
}
const species = names.map((name) =>
  name.replace(/-(normal|plant|altered|land|red-striped|standard|male|incarnate|ordinary|aria|shield|average|50|baile|midday|solo|red-meteor|disguised)$/, "")
);
function search(input) {
  const key = input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/[.’']/g, "")
    .replace(/[: ]+/g, "-");
  const id = /^\d+$/.test(key)
    ? Number(key)
    : names.findIndex((name, i) => name === key || species[i] === key);
  if (id < 1 || id > 809)
    return (msg.textContent =
      "Escribe una especie de las generaciones I a VII o un número del 1 al 809.");
  lookup(id);
}
function randomPick() {
  if (busy) return;
  const saved = rows("saved");
  lookup(
    !Device.online() && saved.length
      ? +saved[Math.floor(Math.random() * saved.length)].id
      : 1 + Math.floor(Math.random() * 809),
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
function detail(p, source) {
  current = +p.id;
  msg.textContent = "";
  scrollTo(0, 0);
  const fav = +p.favorito;
  view.innerHTML = `<button onclick="go(tab)">‹ ${tabs[tab]}</button>
<div class="panel"><small>${number(current)} · ${source}</small><img class="hero" src="${p.imagen}"><h1>${title(current)}</h1><em>${p.tipo1}</em>${p.tipo2 ? "<em>" + p.tipo2 + "</em>" : ""}
<section>Peso<b>${p.peso} kg</b></section><section>Altura<b>${p.altura} m</b></section><section>Experiencia base<b>${+p.exp < 0 ? "Sin dato" : p.exp}</b></section>
${fav ? `<p>★ ${date(p.marca)} · ${p.bateria == null ? "Batería desconocida" : p.bateria + "% de batería"}</p>` : ""}</div>
<div class="row"><button class="red" id="star">${fav ? "★ Quitar favorito" : "☆ Añadir favorito"}</button><button class="dark" id="send">Compartir</button></div>`;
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
