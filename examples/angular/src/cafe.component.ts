import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from "@angular/core";
import { LithaLoader } from "@brahimelghalawi/litha-coffee-loader";

interface Produit {
  id: number;
  nom: string;
}

// Requête simulée de 2 s (remplacez-la par fetch(...) ou HttpClient avec firstValueFrom).
const chargerProduits = (): Promise<Produit[]> =>
  new Promise((resolve) => setTimeout(() => resolve([{ id: 1, nom: "Espresso" }, { id: 2, nom: "Cappuccino" }]), 2000));

@Component({
  selector: "app-cafe",
  schemas: [CUSTOM_ELEMENTS_SCHEMA], // autorise <litha-coffee-loader>
  template: `
    <main>
      <h1>litha-coffee-loader avec Angular</h1>
      <button (click)="charger()">Charger les produits</button>
      <ul>
        @for (p of produits(); track p.id) {
          <li>{{ p.nom }}</li>
        }
      </ul>

      <button (click)="afficher(loader)">Afficher la balise</button>
      <litha-coffee-loader #loader auto-close lang="fr" [messages]="messages" (litha-ready)="statut.set('Bon café !')" />
      <p role="status">{{ statut() }}</p>
    </main>
  `,
})
export class CafeComponent {
  readonly produits = signal<Produit[]>([]);
  readonly statut = signal("");
  readonly messages = ["Torréfaction de vos données…"];

  // Le cas le plus courant : wrap() autour de la requête.
  async charger(): Promise<void> {
    this.produits.set(await LithaLoader.wrap(chargerProduits(), { autoClose: true }));
  }

  // La balise : [messages] en propriété, (litha-ready) en événement.
  afficher(loader: HTMLElementTagNameMap["litha-coffee-loader"]): void {
    this.statut.set("");
    loader.show();
    setTimeout(() => loader.finish(), 2000);
  }
}
