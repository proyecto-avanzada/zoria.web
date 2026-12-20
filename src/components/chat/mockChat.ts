import type { ChatQueryResponse, ContactChannels } from './types';

export const DEFAULT_MOCK_LATENCY_MS = 350;

export const MOCK_CONTACT_CHANNELS: ContactChannels = {
  email: 'soporte@empresa-demo.com',
  phone: '+57 300 123 4567',
  whatsappUrl: 'https://wa.me/573001234567',
  supportUrl: 'https://soporte.empresa-demo.com',
};

const EXPLICIT_ABSTENTION_KEYWORDS = [
  'asesor',
  'humano',
  'reclamo',
  'queja',
  'cotizacion',
  'fuera de tema',
  'no sabes',
] as const;

export interface MockChatOptions {
  latencyMs?: number;
}

function normalizeMessage(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function includesAny(text: string, keywords: readonly string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

export function buildMockChatResponse(
  message: string,
  latencyMs: number = DEFAULT_MOCK_LATENCY_MS,
): ChatQueryResponse {
  const normalized = normalizeMessage(message);

  if (includesAny(normalized, EXPLICIT_ABSTENTION_KEYWORDS)) {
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

  if (
    includesAny(normalized, [
      'hola',
      'buenas',
      'buenos dias',
      'buenas tardes',
      'buenas noches',
    ])
  ) {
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
    includesAny(normalized, ['adios', 'chao', 'hasta luego', 'nos vemos'])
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

  if (normalized.includes('horario')) {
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

  if (includesAny(normalized, ['servicio', 'ofrecen', 'solucion'])) {
    return {
      answer:
        'En esta empresa de demostración ofrecemos atención virtual inteligente, soporte guiado y acompañamiento comercial personalizado.',
      abstained: false,
      interactionCode: 'presentacion_marca',
      audioBase64: null,
      contactChannels: null,
      latencyMs,
    };
  }

  if (includesAny(normalized, ['precio', 'plan', 'tarifa', 'costo'])) {
    return {
      answer:
        'En modo demostración contamos con planes Mensual, 6 meses (pago único) y 1 año (pago único), en modalidad API Zoria o API propia (BYOK).',
      abstained: false,
      interactionCode: 'presentacion_marca',
      audioBase64: null,
      contactChannels: null,
      latencyMs,
    };
  }

  if (includesAny(normalized, ['ubicacion', 'direccion', 'donde estan'])) {
    return {
      answer:
        'Nuestra sede de demostración opera de forma híbrida en Bogotá, con atención digital para todo el país.',
      abstained: false,
      interactionCode: 'asentimiento_amable',
      audioBase64: null,
      contactChannels: null,
      latencyMs,
    };
  }

  if (
    includesAny(normalized, ['equipo', 'quienes son', 'mision', 'vision'])
  ) {
    return {
      answer:
        'Somos un equipo enfocado en brindar experiencias digitales cercanas, claras y confiables con nuestra representante virtual ZORIA.',
      abstained: false,
      interactionCode: 'presentacion_marca',
      audioBase64: null,
      contactChannels: null,
      latencyMs,
    };
  }

  if (includesAny(normalized, ['contacto', 'soporte', 'correo', 'telefono'])) {
    return {
      answer:
        'Puedes escribirnos a soporte@empresa-demo.com o llamarnos al +57 300 123 4567. También te dejo nuestros canales directos.',
      abstained: false,
      interactionCode: 'invitacion_contacto',
      audioBase64: null,
      contactChannels: MOCK_CONTACT_CHANNELS,
      latencyMs,
    };
  }

  // Scope guard de demostración: preguntas personales o fuera de tema se abstienen (RN-01 / RN-02).
  return {
    answer:
      'Solo puedo responder consultas relacionadas con la empresa y su información aprobada. Si necesitas ayuda adicional, puedes comunicarte por nuestros canales oficiales.',
    abstained: true,
    interactionCode: 'invitacion_contacto',
    audioBase64: null,
    contactChannels: MOCK_CONTACT_CHANNELS,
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
