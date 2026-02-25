'use strict';

const store = require('../state/store');

/**
 * GET /players
 * Returns list of currently online players
 */
async function playersRoutes(fastify, opts) {
  fastify.get('/players', {
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            players: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  xuid: { type: ['string', 'null'] },
                  joinedAt: { type: 'string' }
                }
              }
            },
            count: { type: 'number' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const players = store.getPlayers();
    return {
      players,
      count: players.length
    };
  });
}

module.exports = playersRoutes;
