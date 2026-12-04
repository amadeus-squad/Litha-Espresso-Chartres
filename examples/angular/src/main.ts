import "@angular/compiler"; // compilation JIT (exemple sans Angular CLI)
import { bootstrapApplication } from "@angular/platform-browser";
import { CafeComponent } from "./cafe.component";

bootstrapApplication(CafeComponent).catch((error) => console.error(error));
