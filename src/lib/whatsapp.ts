/**
 * Módulo de Integração WhatsApp (Evolution API / Não-oficial)
 * 
 * Este serviço gerencia o envio de notificações e alertas epidemiológicos.
 * Está preparado para conectar à Evolution API externa já existente ou API própria.
 */

interface EvolutionSendTextPayload {
  number: string;
  text: string;
  delay?: number;
}

interface WhatsAppConfig {
  enabled: boolean;
  provider: 'evolution' | 'mock';
  apiUrl: string;
  apiKey: string;
  instanceName: string;
}

function getWhatsAppConfig(): WhatsAppConfig {
  return {
    enabled: process.env.WHATSAPP_ENABLED === 'true',
    provider: (process.env.WHATSAPP_PROVIDER as 'evolution' | 'mock') || 'mock',
    apiUrl: process.env.EVOLUTION_API_URL || 'http://localhost:8080',
    apiKey: process.env.EVOLUTION_API_KEY || '',
    instanceName: process.env.EVOLUTION_INSTANCE || 'desmanchar',
  };
}

/**
 * Formata número de telefone para o padrão DDI + DDD + Número sem caracteres especiais
 * Ex: (98) 98765-4321 -> 5598987654321
 */
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10 || cleaned.length === 11) {
    return `55${cleaned}`;
  }
  return cleaned;
}

/**
 * Envia mensagem de texto via WhatsApp (Evolution API)
 */
export async function sendWhatsAppMessage(to: string, message: string): Promise<{ success: boolean; error?: string }> {
  const config = getWhatsAppConfig();

  if (!config.enabled) {
    console.log('[WhatsApp Mock] Notificação desativada; envio suprimido.');
    return { success: true };
  }

  const formattedNumber = formatPhoneNumber(to);

  if (config.provider === 'evolution') {
    try {
      const encodedInstance = encodeURIComponent(config.instanceName);
      const endpoint = `${config.apiUrl.replace(/\/+$/, '')}/message/sendText/${encodedInstance}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': config.apiKey,
        },
        body: JSON.stringify({
          number: formattedNumber,
          text: message,
          delay: 1200,
        } as EvolutionSendTextPayload),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        const errorText = (await res.text().catch(() => '')).substring(0, 200);
        console.error(`[WhatsApp Evolution Error] Status: ${res.status}`);
        return { success: false, error: `HTTP ${res.status}${errorText ? `: ${errorText}` : ''}` };
      }

      await res.json().catch(() => null);
      return { success: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      console.error('[WhatsApp Evolution Exception]:', msg);
      return { success: false, error: msg };
    }
  }

  return { success: true };
}

/**
 * Dispara alerta de triagem prioritária para a equipe de saúde ou paciente
 */
export async function sendPriorityTriageAlert(params: {
  destinatario: string;
  nomePaciente: string;
  classificacao: string;
  score: number;
  unidadeIndicada?: string;
  municipioNome?: string;
}) {
  const { destinatario, nomePaciente, classificacao, score, unidadeIndicada, municipioNome } = params;

  const msg = [
    `🚨 *ALERTA DE TRIAGEM - ${municipioNome || 'DES-MANCHAR'}* 🚨`,
    ``,
    `Olá, informamos que foi concluída uma nova avaliação de sintomas com classificação prioritária:`,
    `👤 *Paciente:* ${nomePaciente}`,
    `📊 *Classificação:* ${classificacao.replace('_', ' ')} (Score: ${score})`,
    unidadeIndicada ? `🏥 *Unidade indicada:* ${unidadeIndicada}` : '',
    ``,
    `Recomendamos a busca ativa ou comparecimento à unidade de saúde com brevidade para avaliação clínica.`,
    `_Mensagem automática do sistema epidemiológico municipal._`
  ].filter(Boolean).join('\n');

  return sendWhatsAppMessage(destinatario, msg);
}
