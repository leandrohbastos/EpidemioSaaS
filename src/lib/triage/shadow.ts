import { RuleCatalog, ShadowOutcome, TriageInput } from './types';
import { evaluateV2, EvaluateV2Options } from './engine';

function withTimeout<T>(promise: Promise<T> | T, ms: number): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout de execução do shadow (${ms}ms)`)), ms)
    ),
  ]);
}

/**
 * Executa o motor v2 em modo sombra (Shadow Run) de forma totalmente protegida.
 * NUNCA lança exceção. O shadow é pura observação e jamais pode interromper o fluxo público.
 */
export async function runShadowSafely(
  input: TriageInput,
  catalog: RuleCatalog,
  options?: EvaluateV2Options
): Promise<ShadowOutcome> {
  const started = Date.now();
  try {
    const decision = await withTimeout(
      Promise.resolve().then(() => evaluateV2(input, catalog, options)),
      300
    );
    return {
      status: 'ok',
      decision,
      durationMs: Date.now() - started,
    };
  } catch (err: any) {
    console.error('[Triage Shadow Error]:', err?.message || String(err));
    return {
      status: 'erro',
      erro: err?.message || String(err),
      durationMs: Date.now() - started,
    };
  }
}
