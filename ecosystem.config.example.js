module.exports = {
  apps: [{
    name: 'minecraft-avatar',
    script: 'src/server.js',
    cwd: '/data/minecraft-avatar',
    instances: 1,
    autorestart: true,
    watch: false,
    env: {
      NODE_ENV: 'production',
      PORT: 3030,
      BDS_TMUX_SESSION: 'minecraft',
      AVATAR_TOKEN: 'YOUR_AVATAR_TOKEN_HERE'
    },
    log_file: '/data/minecraft-avatar/logs/combined.log',
    error_file: '/data/minecraft-avatar/logs/error.log',
    time: true
  }]
};
