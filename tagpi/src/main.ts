import { mount } from "svelte";
import "./app.css";
import App from "./App.svelte";

// The service worker keeps the page and its fonts for opening offline. It needs https (or localhost).
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !import.meta.env.DEV) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

export default mount(App, { target: document.getElementById("app")! });
