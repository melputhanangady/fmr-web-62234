import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./styles/theme-tokens.css";
import "./styles/modern-enhancements.css";

createRoot(document.getElementById("root")!).render(<App />);
