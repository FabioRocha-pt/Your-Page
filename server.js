/* ============================================================
   Passenger startup file — the entry point Plesk's Node.js
   extension boots (Application Startup File: server.js).

   Passenger patches http.Server.listen(), so the port below is
   nominal: the real bind is to the socket Passenger hands us.
   Keep the call anyway — Passenger waits for it to know the app
   finished starting, and without it the request just hangs.
   ============================================================ */

// Must be set BEFORE next is required — Next reads it at import time to
// decide whether to load the dev or production server. Plesk's
// "Application Mode: production" already sets it; this is the safety net
// for a restart that loses the panel's environment.
process.env.NODE_ENV = process.env.NODE_ENV || "production";

const http = require("http");

// Next 15 ships an ESM/CJS interop shim, so the callable lives on .default
// under require(). Taking either shape keeps this working across upgrades.
const imported = require("next");
const next = imported.default || imported;

const port = Number(process.env.PORT) || 3000;

// dir is explicit rather than implied by cwd: Passenger's working directory
// is not guaranteed to be the application root on every restart path.
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    http.createServer(handle).listen(port, () => {
      console.log(`YourPage ready — production, nominal port ${port}`);
    });
  })
  .catch((err) => {
    // Passenger surfaces this in the app's error log. Exiting non-zero is
    // what makes it show the startup failure instead of a blank 502.
    console.error("Next.js failed to start:", err);
    process.exit(1);
  });
