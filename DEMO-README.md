# sofra-restaurant-sample  (Sofra restaurant)
Static browser-only demo. Nothing is published. Fictional data only.
- Repo name: sofra-restaurant-sample
- Vite base: /sofra-restaurant-sample/   (hash routing, no 404 fallback needed)
- Build output folder: dist/   (deploy workflow in .github/workflows/deploy.yml, Pages)
- Pages: /login, /floor, /orders, /orders/:id, /kitchen, /menu, /reports, /settings
- Demo logins: admin@sofra.demo/admin1234, manager@sofra.demo/manager1234, waiter@sofra.demo/waiter1234, kitchen@sofra.demo/kitchen1234
- How it works: the original Express API code runs inside the page (in-page router + sql.js). Data is saved in this browser's localStorage only; clearing site data resets it.
- Not functional in demo mode: No kitchen/receipt printer or card terminal, no real payments, no server, no cross-device sync, fake password hashing
- A SAMPLE / DEMO banner is shown on every page. EN/AR and light/dark work.
