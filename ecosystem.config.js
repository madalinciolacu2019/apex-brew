module.exports = {
  apps: [
    {
      name: 'coffee-x-f1',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -H 0.0.0.0 -p 5173',
      cwd: './',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 5173,
      },
    },
  ],
};
