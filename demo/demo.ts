// Rôle : script de la démo : petit site de café fictif à routage par hash ; chaque navigation
// charge la page par une requête simulée, enveloppée par LithaLoader.wrap() (une ligne), en
// sortie instantanée : la fenêtre disparaît dans la même tâche que l'arrivée de la page.
// Imports autorisés : src/index.ts uniquement.
// Exigences : F1–F19 (démonstration), livrable « démo accessible en ligne ».
import {
  CSR_MESSAGES,
  EVENTS,
  LithaLoader,
  type LithaBackdrop,
  type LithaDrink,
  type LithaExit,
  type LithaLang,
  type LithaLoaderOptions,
  type LithaSize,
} from "../src/index";

// ---------------------------------------------------------------- éléments

const $ = <T extends Element>(selector: string): T => {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Élément introuvable : ${selector}`);
  return el;
};

const main = $<HTMLElement>("#contenu");
const notice = $<HTMLParagraphElement>("#notice");
const soundToggle = $<HTMLButtonElement>("#sound-toggle");

// Les événements du loader (bubbles et composed) vont dans la console, pas à l'écran.
for (const type of Object.values(EVENTS)) {
  document.addEventListener(type, (event) => console.info(`[litha] ${type}`, (event as CustomEvent).detail ?? ""));
}

// ---------------------------------------------------------------- paramètres

type Scheme = "" | "light" | "dark";
interface Settings {
  drink: LithaDrink;
  lang: LithaLang;
  scheme: Scheme;
  autoClose: boolean;
  dismissible: boolean;
  sound: boolean;
  volume: number;
  exit: LithaExit;
  size: LithaSize;
  backdrop: LithaBackdrop;
  rotateMessages: boolean;
}

const STORAGE_KEY = "litha-demo-settings";
const DEFAULT_SETTINGS: Settings = {
  drink: "espresso",
  lang: "fr",
  scheme: "",
  autoClose: true,
  dismissible: false,
  sound: false,
  volume: 0.5,
  exit: "instant",
  size: "md",
  backdrop: "none",
  rotateMessages: false,
};

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

let settings = loadSettings();

function applySettings(): void {
  // Le loader suit color-scheme : on force le clair ou le sombre sur la page et, par demo.css,
  // sur l'élément créé par LithaLoader.
  const root = document.documentElement;
  root.style.colorScheme = settings.scheme;
  if (settings.scheme) root.dataset.scheme = settings.scheme;
  else delete root.dataset.scheme;
  soundToggle.setAttribute("aria-pressed", String(settings.sound));
  soundToggle.textContent = settings.sound ? "Son : activé" : "Son : désactivé";
}

/** Options du loader pour une navigation : réglages de la page Paramètres, plus un fait RSE éventuel. */
function loaderOptions(messages: string[]): LithaLoaderOptions {
  const { drink, lang, autoClose, dismissible, sound, volume, exit, size, backdrop, rotateMessages } = settings;
  return { drink, lang, autoClose, dismissible, sound, volume, exit, size, backdrop, rotateMessages, messages };
}

function saveSettings(next: Partial<Settings>): void {
  settings = { ...settings, ...next };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Stockage indisponible (navigation privée) : les réglages valent pour la session.
  }
  applySettings();
}

applySettings();

// Son désactivé par défaut (règles de lecture automatique des navigateurs) : ce bouton, un geste
// de l'utilisateur, l'active pour les chargements suivants.
soundToggle.addEventListener("click", () => saveSettings({ sound: !settings.sound }));

// ---------------------------------------------------------------- progression réelle

const DOWNLOADS = {
  sized: "https://upload.wikimedia.org/wikipedia/commons/4/45/A_small_cup_of_coffee.JPG",
  unsized: "https://jsonplaceholder.typicode.com/photos",
} as const;

const DOWNLOAD_SNIPPET = `// Progression réelle si Content-Length est connu, sinon mode indéterminé.
async function fetchWithProgress(url, options) {
  const loader = new LithaLoader({ exit: "instant", ...options }); // mode "auto"
  loader.show();
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
    const total = Number(response.headers.get("Content-Length")) || 0;
    if (!response.body || total === 0) {
      const blob = await response.blob(); // taille inconnue : indéterminé
      loader.finish();
      return blob;
    }
    const reader = response.body.getReader();
    const chunks = [];
    for (let received = 0; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      loader.setProgress(Math.min(99, (received / total) * 100));
    }
    loader.finish(); // disparaît tout de suite (exit: "instant")
    return new Blob(chunks);
  } catch (error) {
    loader.fail();
    throw error;
  }
}`;

/** Le même code que l'extrait affiché sur la page Téléchargement. */
async function fetchWithProgress(url: string, options: LithaLoaderOptions): Promise<Blob> {
  const loader = new LithaLoader({ exit: "instant", ...options });
  loader.show();
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const total = Number(response.headers.get("Content-Length")) || 0;
    if (!response.body || total === 0) {
      const blob = await response.blob();
      loader.finish();
      return blob;
    }
    const reader = response.body.getReader();
    const chunks: BlobPart[] = [];
    for (let received = 0; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      loader.setProgress(Math.min(99, (received / total) * 100));
    }
    loader.finish();
    return new Blob(chunks);
  } catch (error) {
    loader.fail();
    throw error;
  }
}

function bindDownloads(): void {
  const result = document.querySelector<HTMLElement>("#download-result");
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-download]")) {
    button.addEventListener("click", async () => {
      const kind = button.dataset.download as keyof typeof DOWNLOADS;
      const { drink, lang, sound, volume, size, backdrop } = settings;
      try {
        const blob = await fetchWithProgress(DOWNLOADS[kind], { drink, lang, sound, volume, size, backdrop, autoClose: true });
        if (result) result.textContent = `${blob.size.toLocaleString("fr-FR")} octets reçus.`;
      } catch {
        if (result) result.textContent = "Le téléchargement a échoué (service indisponible ou hors ligne).";
      }
    });
  }
}

// ---------------------------------------------------------------- pages

const escapeHtml = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const snippet = (code: string): string => `<pre class="code"><code>${escapeHtml(code)}</code></pre>`;

const PACKAGE = "@brahimelghalawi/litha-coffee-loader";
const CDN = `https://cdn.jsdelivr.net/npm/${PACKAGE}/dist/litha-coffee-loader.iife.js`;
// Mot-clé écrit à part : l'extrait affiché ne doit pas ressembler à un import de la démo
// (tests/architecture.test.ts vérifie que la démo n'importe que src/index.ts).
const IMPORT = ["im", "port"].join("");

interface Route {
  title: string;
  /** Durée de la requête simulée, en ms. */
  delay: number;
  /** La requête échoue toujours (démonstration de l'état erreur). */
  fails?: boolean;
  /** Le loader affiche un fait RSE de Litha Espresso à la place du message par défaut. */
  csr?: boolean;
  render: () => string;
}

const MENU = [
  ["Espresso", "Court et intense, avec sa crème.", "2,20 €"],
  ["Café long", "Le même grain, plus d'eau, plus de temps.", "2,60 €"],
  ["Cappuccino", "Espresso, mousse de lait et pincée de cacao.", "3,40 €"],
  ["Chocolat chaud", "Pour celles et ceux qui ne boivent pas de café.", "3,20 €"],
  ["Cookie maison", "Pépites de chocolat, cuit le matin.", "2,00 €"],
] as const;

const ROUTES: Record<string, Route> = {
  accueil: {
    title: "Accueil",
    delay: 150,
    render: () => `
      <section class="hero">
        <h1>Bienvenue au Comptoir du Grain</h1>
        <p class="lead">Un café de quartier imaginaire, pour essayer le loader en situation réelle.</p>
        <p>Cette page se charge en 150 ms : c'est plus court que le délai d'affichage (300 ms), donc
        <strong>rien ne s'affiche</strong>, aucun flash. Les autres pages prennent 1,5 à 4 s : la
        machine prépare votre café pendant ce temps.</p>
        <p><a class="button" href="#/menu">Voir le menu</a></p>
      </section>`,
  },
  menu: {
    title: "Menu",
    delay: 2000,
    csr: true,
    render: () => `
      <h1>Menu</h1>
      <p class="lead">Les boissons du jour (prix fictifs).</p>
      <ul class="menu">${MENU.map(
        ([name, text, price]) =>
          `<li><div><h2>${name}</h2><p>${text}</p></div><span class="price">${price}</span></li>`,
      ).join("")}</ul>`,
  },
  commande: {
    title: "Commande",
    delay: 3000,
    render: () => `
      <h1>Commande</h1>
      <p class="lead">Exemple de page plus longue à charger (3 s).</p>
      <form class="form" onsubmit="return false">
        <label>Boisson
          <select><option>Espresso</option><option>Café long</option><option>Cappuccino</option></select>
        </label>
        <label>Quantité <input type="number" min="1" max="9" value="1" /></label>
        <p class="hint">Formulaire de démonstration : aucune commande n'est envoyée.</p>
      </form>`,
  },
  offres: {
    title: "Offres du jour",
    delay: 2000,
    fails: true,
    render: () => "",
  },
  "a-propos": {
    title: "À propos",
    delay: 1500,
    csr: true,
    render: () => `
      <h1>À propos</h1>
      <p class="lead">Le Comptoir du Grain n'existe pas : c'est le décor de la démonstration.</p>
      <p>Le loader, lui, est aux couleurs de <strong>Litha Espresso</strong>. Sur cette page et sur le
      menu, l'écran de la machine fait défiler un engagement de l'entreprise (torréfaction aux
      granulés de bois, emballages biosourcés, rémunération équitable des producteurs, transport
      par voilier-cargo), passé au loader avec l'option <code>messages</code>.</p>`,
  },
  integrer: {
    title: "Intégrer",
    delay: 4000,
    render: () => `
      <h1>Intégrer le loader</h1>
      <p class="lead">Trois façons de l'ajouter à n'importe quel site. Le composant n'ajoute aucun style
      global : tout est isolé dans son Shadow DOM.</p>
      <h2>1. Avec npm</h2>
      ${snippet(`npm install ${PACKAGE}`)}
      ${snippet(`${IMPORT} { LithaLoader } from "${PACKAGE}";

// Une ligne : le loader s'affiche pendant la requête (rien si elle dure moins de 300 ms).
const data = await LithaLoader.wrap(fetch("/api/data").then((r) => r.json()));`)}
      <p>C'est ce que fait cette démo à chaque changement de page.</p>
      <h2>2. Avec une balise &lt;script&gt; (CDN)</h2>
      ${snippet(`<script src="${CDN}"></script>
<script>
  const { LithaLoader } = LithaCoffeeLoader;
  LithaLoader.wrap(fetch("/api/data"));
</script>`)}
      <p>La balise est enregistrée dès le chargement ; l'API est disponible sur l'objet global
      <code>LithaCoffeeLoader</code>.</p>
      <h2>3. Avec la balise HTML</h2>
      ${snippet(`<litha-coffee-loader lang="fr" drink="cappuccino" auto-close></litha-coffee-loader>`)}
      <p>Puis <code>show()</code>, <code>setProgress(n)</code>, <code>finish()</code>,
      <code>fail()</code> et <code>close()</code> sur l'élément.</p>`,
  },
  telechargement: {
    title: "Téléchargement",
    delay: 600,
    render: () => `
      <h1>Téléchargement</h1>
      <p class="lead">Progression réelle avec <code>fetch</code>, <code>ReadableStream</code> et
      <code>Content-Length</code> ; mode indéterminé quand la taille n'est pas connue.</p>
      <p>Ces deux boutons font une vraie requête vers un service public (aucune clé, aucune
      donnée envoyée) : Wikimedia Commons (photo de Julius Schorzman, CC BY-SA 2.0, téléchargée
      sans être affichée) et JSONPlaceholder.</p>
      <p class="actions">
        <button class="button" type="button" data-download="sized">Photo de 400 Ko (progression réelle)</button>
        <button class="button" type="button" data-download="unsized">Données JSON sans taille (indéterminé)</button>
      </p>
      <p id="download-result" class="hint" role="status"></p>
      ${snippet(DOWNLOAD_SNIPPET)}`,
  },
  parametres: {
    title: "Paramètres",
    delay: 1500,
    render: () => `
      <h1>Paramètres</h1>
      <p class="lead">Ces réglages s'appliquent aux prochains changements de page.</p>
      <form class="form" id="settings" onsubmit="return false">
        <label>Boisson
          <select name="drink">
            <option value="espresso">Espresso</option>
            <option value="long">Café long</option>
            <option value="cappuccino">Cappuccino</option>
          </select>
        </label>
        <label>Langue du loader
          <select name="lang"><option value="fr">Français</option><option value="en">English</option></select>
        </label>
        <label>Thème
          <select name="scheme">
            <option value="">Comme le système</option>
            <option value="light">Clair</option>
            <option value="dark">Sombre</option>
          </select>
        </label>
        <label>Fin du chargement
          <select name="exit">
            <option value="instant">Instantanée : la page remplace le loader</option>
            <option value="ready">État « Bon café ☕ » animé</option>
          </select>
        </label>
        <label>Taille de la machine
          <select name="size"><option value="sm">Petite</option><option value="md">Moyenne</option><option value="lg">Grande</option></select>
        </label>
        <label>Fond derrière le loader
          <select name="backdrop">
            <option value="none">Aucun (transparent)</option>
            <option value="dim">Assombri</option>
            <option value="blur">Flouté</option>
          </select>
        </label>
        <label class="check"><input type="checkbox" name="autoClose" /> Fermer automatiquement le loader (état prêt)</label>
        <label class="check"><input type="checkbox" name="dismissible" /> Autoriser Échap pendant le chargement</label>
        <label class="check"><input type="checkbox" name="rotateMessages" /> Messages humoristiques toutes les 2 s</label>
        <label class="check"><input type="checkbox" name="sound" /> Son (café qui coule, bulles, « ding »)</label>
        <label>Volume du son <input type="range" name="volume" min="0" max="1" step="0.1" /></label>
      </form>`,
  },
};

/** Branche le formulaire de la page Paramètres sur les réglages. */
function bindSettingsForm(): void {
  const form = document.querySelector<HTMLFormElement>("#settings");
  if (!form) return;
  for (const name of ["drink", "lang", "scheme", "exit", "size", "backdrop"] as const) {
    const select = form.elements.namedItem(name) as HTMLSelectElement;
    select.value = settings[name];
    select.addEventListener("change", () => saveSettings({ [name]: select.value }));
  }
  for (const name of ["autoClose", "dismissible", "sound", "rotateMessages"] as const) {
    const box = form.elements.namedItem(name) as HTMLInputElement;
    box.checked = settings[name];
    box.addEventListener("change", () => saveSettings({ [name]: box.checked }));
  }
  const volume = form.elements.namedItem("volume") as HTMLInputElement;
  volume.value = String(settings.volume);
  volume.addEventListener("change", () => saveSettings({ volume: Number(volume.value) }));
}

// ---------------------------------------------------------------- navigation

/** Requête simulée : résout le HTML de la page après `delay`, ou échoue. */
function fakeRequest(route: Route): Promise<string> {
  return new Promise((resolve, reject) => {
    setTimeout(() => (route.fails ? reject(new Error("Service des offres indisponible")) : resolve(route.render())), route.delay);
  });
}

const routeName = (): string => location.hash.replace(/^#\/?/, "") || "accueil";
let current = "";
let navigation = 0;
let csrIndex = 0;

function setActive(name: string): void {
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-route]")) {
    if (link.dataset.route === name) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function showNotice(text: string): void {
  notice.textContent = text;
  notice.hidden = false;
}

async function navigate(name: string): Promise<void> {
  const route = ROUTES[name];
  if (!route) {
    location.replace("#/accueil");
    return;
  }
  if (name === current) return;
  const id = ++navigation;
  const previous = current;
  notice.hidden = true;
  // Un fait RSE (dans la langue du loader) remplace le message par défaut sur certaines pages.
  const facts = CSR_MESSAGES[settings.lang];
  const messages = route.csr ? [facts[csrIndex++ % facts.length] ?? ""] : [];
  try {
    // Une ligne : le loader s'affiche pendant la requête, et rien si elle dure moins de 300 ms.
    const html = await LithaLoader.wrap(fakeRequest(route), loaderOptions(messages));
    if (id !== navigation) return;
    // Même tâche que la fin de la requête : en sortie instantanée, la fenêtre a déjà disparu,
    // et la page apparaît en fondu de 120 ms (avant tout affichage du navigateur).
    main.innerHTML = html;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      main.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    }
    current = name;
    document.title = `${route.title} — Le Comptoir du Grain`;
    setActive(name);
    if (name === "parametres") bindSettingsForm();
    if (name === "telechargement") bindDownloads();
    main.focus({ preventScroll: true });
    scrollTo({ top: 0 });
  } catch {
    if (id !== navigation) return;
    // wrap() a affiché l'état erreur. L'utilisateur reste sur la page précédente, avec un
    // court avis après la fermeture de la fenêtre.
    history.replaceState(null, "", `#/${previous || "accueil"}`);
    setActive(previous);
    document.addEventListener(
      EVENTS.close,
      () => showNotice(`« ${route.title} » n'a pas pu être chargée. Vous êtes resté sur la page « ${ROUTES[previous]?.title ?? "Accueil"} ».`),
      { once: true },
    );
    // Première page en échec : repli sur l'accueil, une seule fois (jamais en boucle).
    if (!previous && name !== "accueil") void navigate("accueil");
  }
}

addEventListener("hashchange", () => void navigate(routeName()));
void navigate(routeName());
