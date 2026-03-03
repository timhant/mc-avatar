'use strict';

const config = {
  port: parseInt(process.env.PORT || '3030', 10),
  host: '0.0.0.0',

  // tmux session where BDS is running
  bdsSession: process.env.BDS_TMUX_SESSION || 'minecraft',

  // Bearer token for API authentication
  avatarToken: process.env.AVATAR_TOKEN || '',

  // BDS Bridge settings
  bridge: {
    commandTimeout: 5000,    // ms: max time to wait for command result
    captureDelay: 200,       // ms: wait after send-keys before capture-pane
    maxCommandLength: 512,   // chars
    maxRetries: 2,           // number of retry attempts on failure
    blacklist: ['/stop', '/whitelist remove', '/op', '/deop']
  },

  // Log Watcher settings
  watcher: {
    pollInterval: 500,       // ms: how often to poll tmux capture-pane
    captureLines: 200        // lines to capture per poll
  },

  // Rate limit
  rateLimit: {
    max: 10,
    timeWindow: '1 second'
  }
};

module.exports = config;
