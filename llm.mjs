// LLM engine: one ask(system, user) -> text, behind the provider in LLM_PROVIDER (.env).
// Adding a provider = one entry in PROVIDERS with its key name, default model and ask().
import Anthropic from '@anthropic-ai/sdk';
import { env } from './unopim.mjs';

const fail = (status, message) => Object.assign(new Error(message), { status });

let anthropic;

const PROVIDERS = {
  anthropic: {
    keyName: 'ANTHROPIC_API_KEY',
    model: 'claude-opus-5-5',
    async ask(key, model, system, user, maxTokens) {
      anthropic ??= new Anthropic({ apiKey: key });
      // Server-side fallback reroutes a safety decline to another model; only these models accept it.
      const fallback = /^claude-(opus-5|fable-5|sonnet-5-5)/.test(model)
        ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }
        : {};
      try {
        // Streamed so long answers (Fable can think for minutes) don't hit the HTTP timeout.
        const r = await anthropic.beta.messages
          .stream({ model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }], ...fallback })
          .finalMessage();
        if (r.stop_reason === 'refusal') throw fail(502, `Anthropic declined (${r.stop_details?.category ?? 'no reason given'})`);
        if (r.stop_reason === 'max_tokens') throw fail(502, 'The AI answer was cut off (max_tokens)');
        return r.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
      } catch (e) {
        if (e instanceof Anthropic.APIError) throw fail(502, `Anthropic refused (${e.status}): ${e.message}`);
        throw e;
      }
    },
  },
};

const name = env.LLM_PROVIDER || 'anthropic';
const provider = PROVIDERS[name];
if (!provider) throw new Error(`LLM_PROVIDER=${name} is unknown; use one of: ${Object.keys(PROVIDERS).join(', ')}`);
const key = env[provider.keyName];

export const LLM = { provider: name, model: env.LLM_MODEL || provider.model, on: !!key };

/** `model` overrides LLM_MODEL for one call, e.g. a stronger model for an offline job. */
export async function ask(system, user, { model = LLM.model, maxTokens = 16000 } = {}) {
  if (!key) throw fail(503, `AI is off: add ${provider.keyName} to .env (LLM_PROVIDER=${name}) and restart the server.`);
  return provider.ask(key, model, system, user, maxTokens);
}
