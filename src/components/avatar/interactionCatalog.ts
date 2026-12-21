import executiveAvatarUrl from './assets/executive.webp';
import friendlyAvatarUrl from './assets/friendly.webp';
import minimalAvatarUrl from './assets/minimal.webp';
import techAvatarUrl from './assets/tech.webp';
import defaultAvatarGlbUrl from './assets/zoria-avatar.glb?url';
import type {
  AvatarBaseState,
  AvatarCatalogEntry,
  AvatarInteractionCode,
  AvatarPresetId,
  AvatarPresetTheme,
  AvatarStateCode,
} from './types';

export const DEFAULT_AVATAR_PRIMARY_COLOR = '#2563EB';
export const DEFAULT_AVATAR_PRESET: AvatarPresetId = 'friendly';

export const AVATAR_BASE_STATE_CODES: readonly AvatarBaseState[] = [
  'espera_viva',
  'procesando',
  'respondiendo',
] as const;

export const AVATAR_INTERACTION_CODES: readonly AvatarInteractionCode[] = [
  'saludo_entusiasta',
  'celebracion_logro',
  'guino_complice',
  'asentimiento_amable',
  'sorpresa_positiva',
  'invitacion_contacto',
  'pensativo_curioso',
  'corazon_agradecimiento',
  'apoyo_empatico',
  'presentacion_marca',
  'despedida_alegre',
  'micro_reaccion_hover',
] as const;

export const AVATAR_BASE_STATES: Record<
  AvatarBaseState,
  AvatarCatalogEntry<AvatarBaseState>
> = {
  espera_viva: {
    code: 'espera_viva',
    label: 'Espera viva',
    animationClass: 'zoria-avatar--espera-viva',
    durationMs: 3600,
    loop: true,
    expression: 'calm',
    accent: 'pulse_ring',
  },
  procesando: {
    code: 'procesando',
    label: 'Procesando consulta',
    animationClass: 'zoria-avatar--procesando',
    durationMs: 1400,
    loop: true,
    expression: 'thinking',
    accent: 'dots',
  },
  respondiendo: {
    code: 'respondiendo',
    label: 'Respondiendo',
    animationClass: 'zoria-avatar--respondiendo',
    durationMs: 1100,
    loop: true,
    expression: 'speaking',
    accent: 'sound_wave',
  },
};

export const AVATAR_INTERACTION_CATALOG: Record<
  AvatarInteractionCode,
  AvatarCatalogEntry<AvatarInteractionCode>
> = {
  saludo_entusiasta: {
    code: 'saludo_entusiasta',
    label: 'Saludo entusiasta',
    animationClass: 'zoria-avatar--saludo-entusiasta',
    durationMs: 1400,
    loop: false,
    expression: 'happy',
    accent: 'wave_hand',
  },
  celebracion_logro: {
    code: 'celebracion_logro',
    label: 'Celebración de logro',
    animationClass: 'zoria-avatar--celebracion-logro',
    durationMs: 1700,
    loop: false,
    expression: 'celebrating',
    accent: 'confetti',
  },
  guino_complice: {
    code: 'guino_complice',
    label: 'Guiño cómplice',
    animationClass: 'zoria-avatar--guino-complice',
    durationMs: 1200,
    loop: false,
    expression: 'winking',
    accent: 'spark',
  },
  asentimiento_amable: {
    code: 'asentimiento_amable',
    label: 'Asentimiento amable',
    animationClass: 'zoria-avatar--asentimiento-amable',
    durationMs: 1200,
    loop: false,
    expression: 'nodding',
    accent: 'check',
  },
  sorpresa_positiva: {
    code: 'sorpresa_positiva',
    label: 'Sorpresa positiva',
    animationClass: 'zoria-avatar--sorpresa-positiva',
    durationMs: 1300,
    loop: false,
    expression: 'surprised',
    accent: 'stars',
  },
  invitacion_contacto: {
    code: 'invitacion_contacto',
    label: 'Invitación a contacto',
    animationClass: 'zoria-avatar--invitacion-contacto',
    durationMs: 1600,
    loop: false,
    expression: 'inviting',
    accent: 'arrow_card',
  },
  pensativo_curioso: {
    code: 'pensativo_curioso',
    label: 'Pensativo curioso',
    animationClass: 'zoria-avatar--pensativo-curioso',
    durationMs: 1500,
    loop: false,
    expression: 'curious',
    accent: 'question',
  },
  corazon_agradecimiento: {
    code: 'corazon_agradecimiento',
    label: 'Corazón de agradecimiento',
    animationClass: 'zoria-avatar--corazon-agradecimiento',
    durationMs: 1500,
    loop: false,
    expression: 'grateful',
    accent: 'heart',
  },
  apoyo_empatico: {
    code: 'apoyo_empatico',
    label: 'Apoyo empático',
    animationClass: 'zoria-avatar--apoyo-empatico',
    durationMs: 1600,
    loop: false,
    expression: 'empathetic',
    accent: 'warm_halo',
  },
  presentacion_marca: {
    code: 'presentacion_marca',
    label: 'Presentación de marca',
    animationClass: 'zoria-avatar--presentacion-marca',
    durationMs: 1600,
    loop: false,
    expression: 'presenting',
    accent: 'badge',
  },
  despedida_alegre: {
    code: 'despedida_alegre',
    label: 'Despedida alegre',
    animationClass: 'zoria-avatar--despedida-alegre',
    durationMs: 1500,
    loop: false,
    expression: 'waving',
    accent: 'bye_sparkle',
  },
  micro_reaccion_hover: {
    code: 'micro_reaccion_hover',
    label: 'Micro-reacción al pasar el cursor',
    animationClass: 'zoria-avatar--micro-reaccion-hover',
    durationMs: 650,
    loop: false,
    expression: 'sparkle',
    accent: 'hover_glow',
  },
};

export const AVATAR_BASE_STATE_LIST: readonly AvatarCatalogEntry<AvatarBaseState>[] =
  AVATAR_BASE_STATE_CODES.map((code) => AVATAR_BASE_STATES[code]);

export const AVATAR_INTERACTION_LIST: readonly AvatarCatalogEntry<AvatarInteractionCode>[] =
  AVATAR_INTERACTION_CODES.map((code) => AVATAR_INTERACTION_CATALOG[code]);

/**
 * Mapa tipado de modelos 3D (.glb) por preset.
 * Para asignar futuras mascotas 3D (por ejemplo, Riwi, Lú o Milo),
 * solo hay que actualizar la URL correspondiente aquí sin tocar `ZoriaAvatarCanvas.tsx`.
 */
export const AVATAR_MODEL_ASSETS: Record<AvatarPresetId, string> = {
  executive: defaultAvatarGlbUrl,
  tech: defaultAvatarGlbUrl,
  friendly: defaultAvatarGlbUrl,
  minimal: defaultAvatarGlbUrl,
};

export const AVATAR_PRESET_ASSETS: Record<AvatarPresetId, string> = {
  executive: executiveAvatarUrl,
  tech: techAvatarUrl,
  friendly: friendlyAvatarUrl,
  minimal: minimalAvatarUrl,
};

export const AVATAR_PRESET_THEMES: Record<AvatarPresetId, AvatarPresetTheme> = {
  executive: {
    id: 'executive',
    label: 'Ejecutivo',
    secondaryColor: '#0F172A',
    surfaceColor: '#EFF6FF',
    accentGlowColor: '#3B82F6',
  },
  tech: {
    id: 'tech',
    label: 'Tecnológico',
    secondaryColor: '#0EA5E9',
    surfaceColor: '#ECFEFF',
    accentGlowColor: '#06B6D4',
  },
  friendly: {
    id: 'friendly',
    label: 'Cercano',
    secondaryColor: '#38BDF8',
    surfaceColor: '#F0F9FF',
    accentGlowColor: '#60A5FA',
  },
  minimal: {
    id: 'minimal',
    label: 'Minimalista',
    secondaryColor: '#475569',
    surfaceColor: '#F8FAFC',
    accentGlowColor: '#94A3B8',
  },
};

export function isAvatarInteractionCode(
  code: string,
): code is AvatarInteractionCode {
  return Object.prototype.hasOwnProperty.call(AVATAR_INTERACTION_CATALOG, code);
}

export function getAvatarStateEntry(
  code: AvatarStateCode,
): AvatarCatalogEntry<AvatarStateCode> {
  if (isAvatarInteractionCode(code)) {
    return AVATAR_INTERACTION_CATALOG[code];
  }
  return AVATAR_BASE_STATES[code];
}
