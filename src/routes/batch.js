'use strict';

const bridge = require('../bridges/bds');

/**
 * POST /batch
 * Execute multiple BDS commands in sequence
 * 
 * Body:
 * {
 *   "commands": ["say Hello", "tp @s 100 64 200", ...],
 *   "waitMs": 100  // optional, delay between commands (default: 100ms)
 * }
 */
async function batchRoute(fastify, options) {
  fastify.post('/batch', {
    schema: {
      body: {
        type: 'object',
        required: ['commands'],
        properties: {
          commands: {
            type: 'array',
            items: { type: 'string' },
            minItems: 1,
            maxItems: 100  // safety limit
          },
          waitMs: {
            type: 'number',
            minimum: 50,
            maximum: 5000,
            default: 100
          }
        }
      }
    }
  }, async (request, reply) => {
    const { commands, waitMs = 100 } = request.body;

    fastify.log.info({ count: commands.length, waitMs }, 'Batch command request');

    const results = [];
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i];
      const result = await bridge.send(cmd, waitMs);
      
      results.push({
        index: i,
        command: cmd,
        ok: result.ok,
        error: result.error || null
      });

      if (result.ok) {
        successCount++;
      } else {
        failCount++;
        fastify.log.warn({ index: i, cmd, error: result.error }, 'Batch command failed');
      }
    }

    return {
      ok: failCount === 0,
      total: commands.length,
      success: successCount,
      failed: failCount,
      results
    };
  });
}

module.exports = batchRoute;
