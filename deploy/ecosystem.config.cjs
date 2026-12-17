/**
 * PM2 process definition — keeps the site running and restarts it on boot
 * or after a crash.
 *
 *   pm2 start deploy/ecosystem.config.cjs
 *   pm2 save && pm2 startup
 *
 * Secrets are NOT stored here: they live in /etc/recodd.env (root-only) so
 * this file is safe to commit. See deploy/README.md.
 */
module.exports = {
  apps: [
    {
      name: "recodd",
      cwd: "/var/www/recodd",
      // Run Next directly rather than through npm: PM2 then supervises the
      // real server process, so restarts and reloads behave predictably.
      script: "node_modules/next/dist/bin/next",
      // Bind to localhost only — nginx is the only thing that should reach it.
      args: "start -H 127.0.0.1 -p 3000",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 10,
      // A build spike shouldn't kill the app; a genuine leak should.
      max_memory_restart: "600M",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
      out_file: "/var/log/recodd/out.log",
      error_file: "/var/log/recodd/error.log",
      merge_logs: true,
      time: true,
    },
  ],
};
