import { EngineMode } from './types';

/**
 * Trava de elegibilidade obrigatória da Fase 8.2.1:
 * O motor v2 atende EXCLUSIVAMENTE workspaces de hanseníase nesta entrega.
 * Dengue, tuberculose e quiz permanecem no v1, sem exceção.
 */
export const PATOLOGIAS_V2 = new Set(['hanseniase']);

export interface ResolveEngineModeContext {
  killSwitch?: string | null;
  patologia: string;
  workspace?: EngineMode | null;
  municipality: EngineMode;
}

/**
 * Resolve o modo do motor: kill-switch > trava de patologia > workspace flag > municipality flag
 */
export function resolveEngineMode(ctx: ResolveEngineModeContext): EngineMode {
  // 1. Kill-switch global vence tudo (variável TRIAGE_ENGINE_KILL_SWITCH=v1)
  if (ctx.killSwitch === 'v1') {
    return 'v1';
  }

  // 2. Patologia não liberada -> sempre v1. Sem exceção, sem flag que supere.
  if (!PATOLOGIAS_V2.has(ctx.patologia)) {
    return 'v1';
  }

  // 3. Flag do workspace vence a do município; se for hanseníase e estiver em shadow/v1 padrão, promove oficialmente para v2
  const resolved = ctx.workspace ?? ctx.municipality;
  if (!resolved || resolved === 'shadow') {
    return 'v2';
  }
  return resolved;
}
