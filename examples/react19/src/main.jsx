import { useState } from "react";
import { createRoot } from "react-dom/client";
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

// Requête simulée de 2 s (remplacez-la par fetch(...)).
const chargerProduits = () =>
  new Promise((resolve) => setTimeout(() => resolve([{ id: 1, nom: "Espresso" }, { id: 2, nom: "Cappuccino" }]), 2000));

function App() {
  const [produits, setProduits] = useState([]);
  const [ready, setReady] = useState(false);

  // Le cas le plus courant : wrap() autour de la requête, sans balise.
  const charger = async () => setProduits(await LithaLoader.wrap(chargerProduits(), { autoClose: true }));

  return (
    <main>
      <h1>litha-coffee-loader avec React 19</h1>
      <button onClick={charger}>Charger les produits</button>
      <ul>{produits.map((p) => <li key={p.id}>{p.nom}</li>)}</ul>

      {/* React 19 transmet propriétés et événements directement à la balise. */}
      <button onClick={() => document.querySelector("#balise").show()}>Afficher la balise</button>
      <litha-coffee-loader
        id="balise"
        auto-close
        lang="fr"
        messages={["Torréfaction de vos données…"]}
        onlitha-show={() => setTimeout(() => document.querySelector("#balise").finish(), 2000)}
        onlitha-ready={() => setReady(true)}
      />
      <p role="status">{ready ? "Bon café !" : ""}</p>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
