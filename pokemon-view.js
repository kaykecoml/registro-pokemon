import { HABITATS } from "./habitats.js";
import { powerToDamage, accuracyToRPG, ppToRPG } from "./utils.js";
let statsChart = null;
let contestChart = null;

function convertStat(value) {
  const base = Math.floor(value / 10);
  return value % 10 >= 5 ? base + 1 : base;
}

function half(v) {
  return Math.floor(v / 2);
}

const params = new URLSearchParams(window.location.search);
let currentId = Number(params.get("id")) || 1;

let loreData = [];

async function init() {
  const loreRes = await fetch("json/dex-lore.json");
  loreData = await loreRes.json();

  loadPokemonById(currentId);
}

init();
let isLegendary = false;
let basePokemon = null;

function loadPokemon(p) {
  const dex = p.id;
  basePokemon = p;
  loadSpeciesData(p);
  document.getElementById("dex").textContent =
    `#${String(dex).padStart(3, "0")}`;

  document.getElementById("name").textContent =
    p.name.charAt(0).toUpperCase() + p.name.slice(1);

  document.getElementById("official-art").src =
    p.sprites.other["official-artwork"].front_default;

document.getElementById("size").textContent =
  `${p.height / 10} m • ${p.weight / 10} kg`;

fetch(p.species.url)
  .then(res => res.json())
  .then(species => {
isLegendary = species.is_legendary
renderForms(species.varieties, p.name);

    /* GÊNERO */
    if (species.gender_rate === -1) {
      document.getElementById("gender").textContent = "Sem gênero";
    } else {
      const female = species.gender_rate * 12.5;
      const male = 100 - female;
      document.getElementById("gender").textContent =
        `♂ ${male}% • ♀ ${female}%`;
    }

    /* EGG GROUP */
    document.getElementById("egg-group").textContent =
      species.egg_groups
        .map(g => g.name)
        .join(", ");
  });

  /* TIPOS */
  const types = p.types.map(t => t.type.name);
  document.getElementById("types").innerHTML =
    types.map(t => `<img src="assets/types/${t}.png">`).join("");

  /* HABILIDADES */
  document.getElementById("abilities").innerHTML =
    p.abilities
      .map(a =>
        a.is_hidden
          ? `${a.ability.name} (Oculta)`
          : a.ability.name
      )
      .join("<br>");

  /* STATUS RPG */
  const statsRaw = {};
  p.stats.forEach(s => statsRaw[s.stat.name] = s.base_stat);

const rpgStats = {
  hp: convertStat(statsRaw.hp),
  attack: convertStat(statsRaw.attack),
  defense: convertStat(statsRaw.defense),
  spAttack: convertStat(statsRaw["special-attack"]),
  spDefense: convertStat(statsRaw["special-defense"]),
  speed: convertStat(statsRaw.speed)
};

renderStats(rpgStats);
renderContest(rpgStats);

  /* MOVES */
  const moveList = p.moves.map(m => m.move.name);
renderMovements({
  stats: rpgStats,
  types,
  moves: moveList,
  abilities: p.abilities.map(a => a.ability.name),
  legendary: isLegendary
});

  /* DEX ENTRY */
const lore = loreData.find(l => Number(l.dex) === Number(p.id));
  document.getElementById("dex-entry").textContent =
    lore ? lore.dex_entry : "—";


renderDamageRelations(types);
renderHabitats(p.id);
renderMoves(p.moves);
}

async function renderMoves(moves) {
  const levelTbody = document.getElementById("level-moves");
  const otherTbody = document.getElementById("other-moves");

  levelTbody.innerHTML = "";
  otherTbody.innerHTML = "";

  const levelMoves = [];

  for (const m of moves) {
    const details = await fetch(m.move.url).then(r => r.json());

const latest =
  m.version_group_details
    .filter(v => v.level_learned_at !== undefined)
    .at(-1);

    if (!latest) continue;

    const power = powerToDamage(details.power);
    const acc   = accuracyToRPG(details.accuracy || 100);
    const pp    = ppToRPG(details.pp || 0);

    const typeIcon = `<img src="assets/types/${details.type.name}.png">`;
    const categoryIcon = getCategoryIcon(details.damage_class.name);

    if (latest.move_learn_method.name === "level-up") {
levelMoves.push({
  level: latest.level_learned_at,
  name: details.name,
  details,
  typeIcon,
  categoryIcon,
  power,
  acc,
  pp
});

    } else {
      addRow(
        otherTbody,
        latest.move_learn_method.name.toUpperCase(),
        details,
        typeIcon,
        categoryIcon,
        power,
        acc,
        pp,
      );
    }
  }

  // ORDENA POR NÍVEL (CRESCENTE)
  levelMoves
    .sort((a, b) => a.level - b.level)
    .forEach(m =>
      addRow(
        levelTbody,
        m.level,
        m.details,
        m.typeIcon,
        m.categoryIcon,
        m.power,
        m.acc,
        m.pp,
      )
    );
}
async function loadPokemonById(idOrName) {
  currentId = idOrName;

  const pokeRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${idOrName}`);
  const pokemon = await pokeRes.json();

  loadPokemon(pokemon);

  // atualiza a URL sem recarregar
  history.pushState(null, "", `?id=${pokemon.id}`);
}

function renderForms(varieties, baseName) {
  const container = document.getElementById("form-buttons");
  container.innerHTML = "";

  varieties.forEach(v => {
    const name = v.pokemon.name;

    // IGNORA a forma base
    if (name === baseName) return;

    // MEGA
    if (name.includes("mega")) {
      const img = document.createElement("img");
      img.src = "assets/mega.png";
      img.className = "form-btn";
      img.title = "Mega Evolução";
      img.onclick = () => loadForm(name);
      container.appendChild(img);
      return;
    }

    // GIGANTAMAX
    if (name.includes("gmax")) {
      const img = document.createElement("img");
      img.src = "assets/gigantamax.png";
      img.className = "form-btn";
      img.title = "Gigantamax";
      img.onclick = () => loadForm(name);
      container.appendChild(img);
      return;
    }

    // FORMAS REGIONAIS / OUTRAS
    const btn = document.createElement("button");
    btn.textContent = name.replace(baseName + "-", "");
    btn.className = "tab-btn";
    btn.onclick = () => loadForm(name);
    container.appendChild(btn);
  });
}

function loadForm(name) {
  fetch(`https://pokeapi.co/api/v2/pokemon/${name}`)
    .then(res => res.json())
    .then(pokemon => {
      applyPokemonData(pokemon);
    });
}

function applyPokemonData(p) {
  document.getElementById("official-art").src =
    p.sprites.other["official-artwork"].front_default ||
    p.sprites.front_default;

  /* TIPOS */
  const types = p.types.map(t => t.type.name);
  document.getElementById("types").innerHTML =
    types.map(t => `<img src="assets/types/${t}.png">`).join("");

  /* HABILIDADES */
  document.getElementById("abilities").innerHTML =
    p.abilities
      .map(a =>
        a.is_hidden
          ? `${a.ability.name} (Oculta)`
          : a.ability.name
      )
      .join("<br>");

  /* STATUS RPG */
  const statsRaw = {};
  p.stats.forEach(s => statsRaw[s.stat.name] = s.base_stat);

  const rpgStats = {
    hp: convertStat(statsRaw.hp),
    attack: convertStat(statsRaw.attack),
    defense: convertStat(statsRaw.defense),
    spAttack: convertStat(statsRaw["special-attack"]),
    spDefense: convertStat(statsRaw["special-defense"]),
    speed: convertStat(statsRaw.speed)
  };

  renderStats(rpgStats);
  renderContest(rpgStats);
  renderDamageRelations(types);
  renderHabitats(p.id);
  renderMoves(p.moves);
}

async function loadSpeciesData(p) {
  const species = await fetch(p.species.url).then(r => r.json());
  isLegendary = species.is_legendary;
  renderForms(species.varieties, p.name);
}

function getCategoryIcon(damageClass) {
  return `<img src="assets/icons/${damageClass}.png" class="status-icon">`;
}

function addRow(tbody, col1, move, typeIcon, categoryIcon, dmg, acc, pp) {
  const isStatus = move.damage_class.name === "status";

  const tr = document.createElement("tr");

  tr.innerHTML = `
    <td>${col1}</td>
    <td>${move.name.replace("-", " ")}</td>
    <td>${typeIcon}</td>
    <td>${categoryIcon}</td>
    <td>${isStatus ? "—" : dmg}</td>
    <td>${acc}</td>
    <td>${pp}</td>
  `;

  tbody.appendChild(tr);
}

function renderDamageRelations(types) {
  fetch(`https://pokeapi.co/api/v2/type/${types[0]}`)
    .then(res => res.json())
    .then(type1 => {

      let relations = {};

      function apply(rel, mult) {
        rel.forEach(t => {
          relations[t.name] = (relations[t.name] || 1) * mult;
        });
      }

      apply(type1.damage_relations.double_damage_from, 2);
      apply(type1.damage_relations.half_damage_from, 0.5);
      apply(type1.damage_relations.no_damage_from, 0);

      if (types[1]) {
        fetch(`https://pokeapi.co/api/v2/type/${types[1]}`)
          .then(res => res.json())
          .then(type2 => {
            apply(type2.damage_relations.double_damage_from, 2);
            apply(type2.damage_relations.half_damage_from, 0.5);
            apply(type2.damage_relations.no_damage_from, 0);
            renderRelations(relations);
          });
      } else {
        renderRelations(relations);
      }
    });
}

function renderHabitats(pokedexNumber) {
  const list = document.getElementById("habitat-list");
  list.innerHTML = "";

  const habitatsEncontrados = HABITATS.filter(habitat =>
    habitat.pokedex.map(Number).includes(Number(pokedexNumber))
  );

  if (habitatsEncontrados.length === 0) {
    return; // não mostra nada
  }

  habitatsEncontrados.forEach(habitat => {
    const li = document.createElement("li");
    li.className = "habitat-item";
    li.textContent = habitat.nome;
    list.appendChild(li);
  });
}

function renderRelations(rel) {
document.getElementById("weaknesses").innerHTML = "";
document.getElementById("resistances").innerHTML = "";
document.getElementById("immunities").innerHTML = "";
  const weak = [];
  const resist = [];
  const immune = [];

Object.entries(rel).forEach(([type, value]) => {
  if (value === 1) return;

    if (value === 0) immune.push(type);
    else if (value > 1) weak.push({ type, value });
    else if (value < 1) resist.push({ type, value });
  });

  document.getElementById("weaknesses").innerHTML =
    weak.map(w =>
      `<img src="assets/types/${w.type}.png"
       class="${w.value >= 4 ? 'x4-weak' : ''}">`
    ).join("");

  document.getElementById("resistances").innerHTML =
    resist.map(r =>
      `<img src="assets/types/${r.type}.png"
       class="${r.value <= 0.25 ? 'x4-resist' : ''}">`
    ).join("");

  document.getElementById("immunities").innerHTML =
    immune.map(t =>
      `<img src="assets/types/${t}.png">`
    ).join("");
}

function goPrev() {
  if (currentId > 1) {
    loadPokemonById(currentId - 1);
  }
}

function goNext() {
  loadPokemonById(Number(currentId) + 1);
}

function goToDex(n) {
  if (n < 1) return;
  window.location.href = `pokemon-view.html?id=${n}`;
}

function playCry() {
  new Audio(
    `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${currentId}.ogg`
  ).play();
}

function contestValue(rpgStat) {
  return Math.min(3, Math.floor(rpgStat / 3));
}

function renderTypeRow(containerId, title, types, mode) {
  if (!types || Object.keys(types).length === 0) return;

  const container = document.getElementById(containerId);
  container.innerHTML = `<strong>${title}</strong>`;

  const row = document.createElement("div");
  row.className = "type-row";

  Object.entries(types).forEach(([type, value]) => {
    const span = document.createElement("span");
    span.className = `type ${type}`;

    span.textContent =
      mode === "weak" ? `${type} x${value}` :
      mode === "resist" ? `${type} x${value}` :
      type;

    if (value === 4 && mode === "weak") {
      span.classList.add("x4-weak");
    }

    if (value === 0.25 && mode === "resist") {
      span.classList.add("x4-resist");
    }

    row.appendChild(span);
  });
  container.innerHTML = `<strong>${title}</strong>`;
  container.appendChild(row);
}


const nameInput = document.getElementById("dexSearchInput");
const dexInput  = document.getElementById("dexNumberInput");
const btn = document.getElementById("dexSearchBtn");

function goToPokemon() {
  const nameValue = nameInput.value.trim().toLowerCase();
  const dexValue  = dexInput.value.trim();

  if (dexValue) {
    loadPokemonById(dexValue);
  } else if (nameValue) {
    loadPokemonById(nameValue);
  }
}

btn.addEventListener("click", goToPokemon);

[nameInput, dexInput].forEach(input =>
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") goToPokemon();
  })
);

function renderMovements(data) {
  const { stats, types, moves, abilities, legendary } = data;
  const list = document.getElementById("movements");
  list.innerHTML = "";

  const bonus = legendary ? 5 : 0;
const hasMove = m =>
  moves.includes(m.toLowerCase().replace(" ", "-"));

  /* TERRESTRE */
  let terrestre = 3 + half(stats.speed);
  if (hasMove("agility")) terrestre += 2;
  terrestre += bonus;
  add("Terrestre", terrestre);

  /* ESCAVAÇÃO */
  if (["dig","sand-tomb","bulldoze","high-horsepower","scorching-sands"].some(hasMove)) {
    let esc = 2 + half(stats.attack);
    if (!types.includes("ground")) esc = half(esc);
    esc += bonus;
    add("Escavação", esc);
  }

  /* NATAÇÃO */
  let nat = 2 + half(stats.defense);
  if (!types.includes("water") && !types.includes("dragon")) nat = half(nat);
  if (hasMove("surf")) nat += 3;
  nat += bonus;
  add("Natação", nat);

  /* SUBAQUÁTICO */
  if (["dive","waterfall","surf","whirlpool"].some(hasMove)) {
    let sub = 3 + half(stats.hp) + bonus;
    add("Subaquático", sub);
  }

  /* VOO */
  if (
    ["fly","tailwind","roost","aerial-ace","sky-drop"].some(hasMove) ||
    abilities.includes("levitate")
  ) {
    let voo = 4 + half(stats.speed);
    if (!types.includes("flying") && !types.includes("dragon")) voo = half(voo);
    voo += bonus;
    add("Voo", voo);
  }

  function add(name, val) {
    const li = document.createElement("li");
    li.innerHTML = `<span>${name}</span><strong>${val}</strong>`;
    list.appendChild(li);
  }
}

function renderStats(rpgStats) {
if (statsChart) statsChart.destroy();
  document.getElementById("stat-hp").textContent = rpgStats.hp;
  document.getElementById("stat-atk").textContent = rpgStats.attack;
  document.getElementById("stat-def").textContent = rpgStats.defense;
  document.getElementById("stat-spatk").textContent = rpgStats.spAttack;
  document.getElementById("stat-spdef").textContent = rpgStats.spDefense;
  document.getElementById("stat-spd").textContent = rpgStats.speed;

  statsChart = new Chart(document.getElementById("statsRadar"), {
    type: "radar",
    data: {
      labels: ["HP", "ATK", "DEF", "Sp.ATK", "Sp.DEF", "SPD"],
      datasets: [{
        data: [
          rpgStats.hp,
          rpgStats.attack,
          rpgStats.defense,
          rpgStats.spAttack,
          rpgStats.spDefense,
          rpgStats.speed
        ],
        backgroundColor: "rgba(123, 220, 101, 0.2)",
        borderColor: "#7bdc65",
        pointRadius: 0
      }]
    },
    options: {
      responsive: false,
      maintainAspectRatio: false,
      layout: { padding: 20 },
      scales: {
        r: {
          ticks: { display: false },
          grid: { color: "#2f6b44" },
          angleLines: { color: "#2f6b44" },
          pointLabels: {
            padding: 10,
            font: { size: 11 },
            color: "#eaffea"
          }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

function renderContest(rpgStats) {
  if (contestChart) contestChart.destroy();

  const contest = {
    beauty: contestValue(rpgStats.spAttack),
    cute: contestValue(rpgStats.speed),
    style: contestValue(rpgStats.attack),
    smart: contestValue(rpgStats.spDefense),
    tough: contestValue(rpgStats.defense)
  };

  document.getElementById("contest-beauty").textContent = contest.beauty;
  document.getElementById("contest-cute").textContent = contest.cute;
  document.getElementById("contest-style").textContent = contest.style;
  document.getElementById("contest-smart").textContent = contest.smart;
  document.getElementById("contest-tough").textContent = contest.tough;

  renderContestRadar(contest);
}

function renderContestRadar(contest) {
if (contestChart) contestChart.destroy();
 contestChart = new Chart(document.getElementById("contestRadar"), {
    type: "radar",
    data: {
      labels: ["Beleza", "Fofura", "Estilo", "Inteligência", "Vigor"],
      datasets: [{
        data: Object.values(contest),
        backgroundColor: "rgba(255, 105, 180, 0.35)",
        borderColor: "#ff69b4",
        borderWidth: 3,
        pointRadius: 0
      }]
    },
    options: {
      responsive: false,
      maintainAspectRatio: false,
      layout: { padding: 20 },
      scales: {
        r: {
          min: 0,
          max: 3,
          ticks: { display: false },
          grid: { color: "#2f6b44" },
          angleLines: { color: "#2f6b44" },
          pointLabels: {
            padding: 10,
            font: { size: 11 },
            color: "#eaffea"
          }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

function openTab(e, tab) {
  document.querySelectorAll(".tab-content")
    .forEach(t => t.classList.remove("active"));

  document.querySelectorAll(".tab-btn")
    .forEach(b => b.classList.remove("active"));

  document.getElementById(`${tab}-tab`).classList.add("active");
  e.currentTarget.classList.add("active");
}

document.querySelectorAll(".stats-panel .tab-btn").forEach(btn => {
  btn.addEventListener("click", e => {
    const tab = btn.dataset.tab;

    document
      .querySelectorAll(".stats-panel .tab-content")
      .forEach(t => t.classList.remove("active"));

    document
      .querySelectorAll(".stats-panel .tab-btn")
      .forEach(b => b.classList.remove("active"));

    document.getElementById(`${tab}-tab`).classList.add("active");
    btn.classList.add("active");
  });
});

const otherBtn = document.querySelector('[data-movetab="other"]');
const otherTab = document.getElementById("other-tab");

otherBtn.addEventListener("click", () => {
  otherTab.classList.toggle("active");
  otherBtn.classList.toggle("active");
});


/* ===== BOTÃO DE CHORO ===== */
document.querySelector(".cry-btn")
  ?.addEventListener("click", playCry);

/* ===== NAVEGAÇÃO ===== */
document.querySelector(".nav-btn.left")
  ?.addEventListener("click", goPrev);

document.querySelector(".nav-btn.right")
  ?.addEventListener("click", goNext);

/* ===== ABAS DE GOLPES ===== */
document.querySelectorAll(".move-tab-buttons .tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.movetab;

    // desativa conteúdos
    document.querySelectorAll("#level-tab, #other-tab")
      .forEach(t => t.classList.remove("active"));

    // desativa botões
    document.querySelectorAll(".move-tab-buttons .tab-btn")
      .forEach(b => b.classList.remove("active"));

    // ativa o correto
    document.getElementById(`${tab}-tab`).classList.add("active");
    btn.classList.add("active");
  });
});
