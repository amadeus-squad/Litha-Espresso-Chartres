import { useEffect, useRef } from "react";
import "@brahimelghalawi/litha-coffee-loader";

// React 18 et avant : les propriétés objet et les événements passent par une ref.
export function CoffeeLoader({ messages, progress, onReady }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    el.messages = messages;
    el.addEventListener("litha-ready", onReady);
    return () => el.removeEventListener("litha-ready", onReady);
  }, [messages, onReady]);

  useEffect(() => {
    if (progress === 0) ref.current.show();
    else ref.current.setProgress(progress);
  }, [progress]);

  return <litha-coffee-loader ref={ref} mode="determinate" auto-close lang="fr" />;
}
