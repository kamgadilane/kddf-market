import { createRoot } from "react-dom/client";
import { useState } from "react";
import CameraInput from "@/components/CameraInput";
declare global { interface Window { __picked: { name: string; type: string; size: number }[]; } }
window.__picked = [];
function App() {
  const [n, setN] = useState(0);
  return (
    <div>
      <CameraInput id="t1" kind="image-video" maxSeconds={3} onPick={(f) => { window.__picked.push(...f.map((x) => ({ name: x.name, type: x.type, size: x.size }))); setN(n + 1); }} />
      <p id="count">{n}</p>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
