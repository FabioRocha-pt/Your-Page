// PM2 process file for a plain Linux VPS (no Plesk/Passenger).
//   pm2 start deploy/ecosystem.config.cjs && pm2 save
// One instance on purpose: lib/ratelimit.ts counts in process memory, so
// cluster mode would multiply every rate limit by the instance count.
module.exports = {
  apps: [
    {
      name: "yourpage",
      cwd: __dirname + "/..",
      script: "server.js",
      instances: 1,
      exec_mode: "fork",
      max_memory_restart: "600M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
  ],
};
