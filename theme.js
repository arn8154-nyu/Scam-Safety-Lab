// Loads before the page is drawn, so someone who chose dark mode doesn't see a
// flash of white first. The Dark mode button itself is in app.js.
try {
  if (localStorage.getItem("ssl-theme") === "dark") { document.documentElement.setAttribute("data-theme", "dark"); }
} catch (e) { /* storage blocked: the page stays light */ }
