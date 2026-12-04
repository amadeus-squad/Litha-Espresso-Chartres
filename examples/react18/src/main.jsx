import { useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { CoffeeLoader } from "./CoffeeLoader.jsx";

const MESSAGES = ["Préparation de votre commande…"];

function App() {
  const [progress, setProgress] = useState(null);
  const [status, setStatus] = useState("");
  const onReady = useCallback(() => setStatus("Bon café !"), []);

  const start = () => {
    setStatus("");
    setProgress(0);
    let value = 0;
    const timer = setInterval(() => {
      value += 20;
      setProgress(value); // 100 % appelle finish()
      if (value >= 100) clearInterval(timer);
    }, 500);
  };

  return (
    <main>
      <h1>litha-coffee-loader avec React 18</h1>
      <button onClick={start}>Lancer un chargement</button>
      <p role="status">{status}</p>
      {progress !== null && <CoffeeLoader messages={MESSAGES} progress={progress} onReady={onReady} />}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
