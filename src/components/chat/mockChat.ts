import type { ChatQueryResponse, ContactChannels } from './types';

export const DEFAULT_MOCK_LATENCY_MS = 350;

export const MOCK_CONTACT_CHANNELS: ContactChannels = {
  email: 'soporte@empresa-demo.com',
  phone: '+57 300 123 4567',
  whatsappUrl: 'https://wa.me/573001234567',
  supportUrl: 'https://soporte.empresa-demo.com',
};

const ABSTENTION_KEYWORDS = [
  'contacto',
  'soporte',
  'asesor',
  'humano',
  'reclamo',
  'cotizacion',
  'cotización',
  'precio',
  'fuera de tema',
  'no sabes',
] as const;

export interface MockChatOptions {
  latencyMs?: number;
}

function shouldAbstain(normalizedMessage: string): boolean {
  return ABSTENTION_KEYWORDS.some((keyword) =>
    normalizedMessage.includes(keyword),
  );
}

export function buildMockChatResponse(
  message: string,
  latencyMs: number = DEFAULT_MOCK_LATENCY_MS,
): ChatQueryResponse {
  const normalized = message.trim().toLowerCase();

  if (shouldAbstain(normalized)) {
    return {
      answer:
        'Prefiero no inventar una respuesta sobre ese tema. Te comparto nuestros canales oficiales para que un asesor te ayude directamente.',
      abstained: true,
      interactionCode: 'invitacion_contacto',
      audioBase64: null,
      contactChannels: MOCK_CONTACT_CHANNELS,
      latencyMs,
    };
  }

  if (normalized.includes('hola') || normalized.includes('buenas')) {
    return {
      answer:
        '¡Hola! Qué alegría saludarte. Estoy en modo demostración lista para resolver tus dudas sobre la empresa.',
      abstained: false,
      interactionCode: 'saludo_entusiasta',
      audioBase64: null,
      contactChannels: null,
      latencyMs,
    };
  }

  if (normalized.includes('gracias')) {
    return {
      answer:
        '¡Con mucho gusto! Gracias por conversar conmigo. Si necesitas algo más, aquí estaré.',
      abstained: false,
      interactionCode: 'corazon_agradecimiento',
      audioBase64: null,
      contactChannels: null,
      latencyMs,
    };
  }

  if (
    normalized.includes('adios') ||
    normalized.includes('adiós') ||
    normalized.includes('chao') ||
    normalized.includes('hasta luego')
  ) {
    return {
      answer: '¡Hasta pronto! Que tengas un excelente día.',
      abstained: false,
      interactionCode: 'despedida_alegre',
      audioBase64: null,
      contactChannels: null,
      latencyMs,
    };
  }

  return {
    answer:
      '¡Con gusto! Nuestro horario de atención de demostración es de lunes a viernes de 8:00 a.m. a 6:00 p.m.',
    abstained: false,
    interactionCode: 'asentimiento_amable',
    audioBase64: null,
    contactChannels: null,
    latencyMs,
  };
}

export function mockSendChatMessage(
  message: string,
  options: MockChatOptions = {},
): Promise<ChatQueryResponse> {
  const latencyMs = options.latencyMs ?? DEFAULT_MOCK_LATENCY_MS;

  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve(buildMockChatResponse(message, latencyMs));
    }, latencyMs);
  });
}
