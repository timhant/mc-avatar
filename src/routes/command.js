'use strict';

const bridge = require('../bridges/bds');
const store = require('../state/store');

/**
 * POST /command
 * Send a raw BDS command and return output
 *
 * Body: { cmd: string, waitMs?: number }
 * Response: { ok: boolean, output: string[], error?: string }
 */
async function commandRoutes(fastify, opts) {
  fastify.post('/command', {
    schema: {
      body: {
        type: 'object',
        required: ['cmd'],
        properties: {
          cmd: { type: 'string', minLength: 1, maxLength: 512 },
          waitMs: { type: 'number', minimum: 0, maximum: 10000 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            output: { type: 'array', items: { type: 'string' } },
            error: { type: 'string' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const { cmd, waitMs } = request.body;

    // Log the command for audit
    fastify.log.info({ cmd, waitMs, ip: request.ip }, 'Command received');

    // Store audit event
    store.addEvent({ type: 'command', cmd, ip: request.ip });

    // Send to BDS
    const result = await bridge.send(cmd, waitMs);

    fastify.log.info({ cmd, ok: result.ok, error: result.error }, 'Command result');

    return result;
  });
}

module.exports = commandRoutes;
