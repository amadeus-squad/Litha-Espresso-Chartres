<script>
  import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

  // Requête simulée de 2 s (remplacez-la par fetch(...)).
  const chargerProduits = () =>
    new Promise((resolve) => setTimeout(() => resolve([{ id: 1, nom: "Espresso" }, { id: 2, nom: "Cappuccino" }]), 2000));

  let produits = $state([]);
  let statut = $state("");
  let loader;
  const messages = ["Torréfaction de vos données…"];

  // Le cas le plus courant : wrap() autour de la requête.
  async function charger() {
    produits = await LithaLoader.wrap(chargerProduits(), { autoClose: true });
  }

  // La balise : Svelte passe {messages} en propriété et onlitha-ready en événement.
  function afficher() {
    statut = "";
    loader.show();
    setTimeout(() => loader.finish(), 2000);
  }
</script>

<main>
  <h1>litha-coffee-loader avec Svelte 5</h1>
  <button onclick={charger}>Charger les produits</button>
  <ul>{#each produits as p (p.id)}<li>{p.nom}</li>{/each}</ul>

  <button onclick={afficher}>Afficher la balise</button>
  <litha-coffee-loader bind:this={loader} auto-close lang="fr" {messages}
    onlitha-ready={() => (statut = "Bon café !")}></litha-coffee-loader>
  <p role="status">{statut}</p>
</main>
