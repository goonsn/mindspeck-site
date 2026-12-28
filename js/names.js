// Fills in the name and the links from config.js. main.js does the same on the front page.
document.querySelectorAll("[data-name]").forEach((e) => { e.textContent = SITE.name; });
document.querySelectorAll("[data-link]").forEach((e) => { if (SITE[e.dataset.link]) e.href = SITE[e.dataset.link]; });
document.querySelectorAll("[data-old-name]").forEach((e) => { e.textContent = SITE.oldName; });
if (!SITE.oldName) document.querySelectorAll("[data-old]").forEach((e) => e.remove());
