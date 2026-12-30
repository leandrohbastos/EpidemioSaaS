import { defaultFormConfig } from './defaultFormConfig';

/**
 * Segurança: formulários já salvos (no banco ou no aparelho) não podem sugerir calor no autoexame.
 * Pele com sensibilidade reduzida pode se queimar sem a pessoa perceber.
 */
export function removerSugestaoDeCalor<T extends { fields?: any[] }>(config: T): T {
  if (!Array.isArray(config?.fields)) return config;
  const seguro = defaultFormConfig.fields.find(f => f.id === 'MANCHA_SENSIBILIDADE')!.text;
  return {
    ...config,
    fields: config.fields.map(f =>
      f?.id === 'MANCHA_SENSIBILIDADE' && /\b(morn|quent|calor)/i.test(f.text || '') ? { ...f, text: seguro } : f
    ),
  };
}
