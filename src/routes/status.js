'use strict';

const bridge = require('../bridges/bds');
const store = require('../state/store');

/**
 * GET /status
 * Returns NPC status + server information
 */
async function statusRoutes(fastify, opts) {
  fastify.get('/status', {
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            online: { type: 'boolean' },
            npc: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                lastKnownPos: {
                  anyOf: [
                    {
                      type: 'object',
                      properties: {
                        x: { type: 'number' },
                        y: { type: 'number' },
                        z: { type: 'number' }
                      }
                    },
                    { type: 'null' }
                  ]
                },
                lastSeen: { type: ['string', 'null'] }
              }
            },
            server: {
              type: 'object',
              properties: {
                playerCount: { type: 'number' },
                uptime: { type: 'number' },
                tmuxSession: { type: 'string' },
                sessionAlive: { type: 'boolean' }
              }
            }
          }
        }
      }
    }
  }, async (request, reply) => {
    const sessionAlive = bridge.sessionExists();

    return {
      online: true,
      npc: store.getNpc(),
      server: {
        playerCount: store.getPlayerCount(),
        uptime: store.getUptime(),
        tmuxSession: bridge.session,
        sessionAlive
      }
    };
  });
}

module.exports = statusRoutes;
