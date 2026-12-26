import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import LiveDemo from "./LiveDemo.tsx"

// Two pages, so there is no router. app.py sends the same file for both addresses.
const demo = location.pathname.replace(/\/$/, "") === "/demo"
if (demo) document.title = "Live demo: Discharge Decoder"

createRoot(document.getElementById("root")!).render(<StrictMode>{demo ? <LiveDemo /> : <App />}</StrictMode>)
