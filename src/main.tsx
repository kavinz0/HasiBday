import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/500-italic.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/caveat/500.css";
import "./styles.css";
import App from "./App";

const Admin = lazy(() => import("./components/Admin"));
const isAdmin = location.pathname.startsWith("/admin");

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isAdmin ? <Suspense fallback={null}><Admin /></Suspense> : <App />}</StrictMode>,
);
