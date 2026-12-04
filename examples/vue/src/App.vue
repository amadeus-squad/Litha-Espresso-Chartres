<script setup>
import { ref } from "vue";
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

// Requête simulée de 2 s (remplacez-la par fetch(...)).
const chargerProduits = () =>
  new Promise((resolve) => setTimeout(() => resolve([{ id: 1, nom: "Espresso" }, { id: 2, nom: "Cappuccino" }]), 2000));

const produits = ref([]);
const loader = ref(null);
const statut = ref("");
const messages = ["Torréfaction de vos données…"];

// Le cas le plus courant : wrap() autour de la requête.
const charger = async () => {
  produits.value = await LithaLoader.wrap(chargerProduits(), { autoClose: true });
};

// La balise : propriétés (:messages) et événements (@litha-ready) directement.
const afficher = () => {
  statut.value = "";
  loader.value.show();
  setTimeout(() => loader.value.finish(), 2000);
};
</script>

<template>
  <main>
    <h1>litha-coffee-loader avec Vue 3</h1>
    <button @click="charger">Charger les produits</button>
    <ul><li v-for="p in produits" :key="p.id">{{ p.nom }}</li></ul>

    <button @click="afficher">Afficher la balise</button>
    <litha-coffee-loader ref="loader" auto-close lang="fr" :messages="messages" @litha-ready="statut = 'Bon café !'" />
    <p role="status">{{ statut }}</p>
  </main>
</template>
