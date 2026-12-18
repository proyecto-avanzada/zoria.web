export type AvatarBaseState = 'espera_viva' | 'procesando' | 'respondiendo';

export type AvatarInteractionCode =
  | 'saludo_entusiasta'
  | 'celebracion_logro'
  | 'guino_complice'
  | 'asentimiento_amable'
  | 'sorpresa_positiva'
  | 'invitacion_contacto'
  | 'pensativo_curioso'
  | 'corazon_agradecimiento'
  | 'apoyo_empatico'
  | 'presentacion_marca'
  | 'despedida_alegre'
  | 'micro_reaccion_hover';

export type AvatarStateCode = AvatarBaseState | AvatarInteractionCode;

export type AvatarPresetId = 'executive' | 'tech' | 'friendly' | 'minimal';

export type AvatarRenderMode = 'preset' | 'image';

export type AvatarExpression =
  | 'calm'
  | 'thinking'
  | 'speaking'
  | 'happy'
  | 'celebrating'
  | 'winking'
  | 'nodding'
  | 'surprised'
  | 'inviting'
  | 'curious'
  | 'grateful'
  | 'empathetic'
  | 'presenting'
  | 'waving'
  | 'sparkle';

export type AvatarAccent =
  | 'none'
  | 'pulse_ring'
  | 'dots'
  | 'sound_wave'
  | 'wave_hand'
  | 'confetti'
  | 'spark'
  | 'check'
  | 'stars'
  | 'arrow_card'
  | 'question'
  | 'heart'
  | 'warm_halo'
  | 'badge'
  | 'bye_sparkle'
  | 'hover_glow';

export interface AvatarCatalogEntry<TCode extends string = AvatarStateCode> {
  code: TCode;
  label: string;
  animationClass: string;
  durationMs: number;
  loop: boolean;
  expression: AvatarExpression;
  accent: AvatarAccent;
}

export interface AvatarPresetTheme {
  id: AvatarPresetId;
  label: string;
  secondaryColor: string;
  surfaceColor: string;
  skinColor: string;
  hairColor: string;
}

export interface AvatarVisualConfig {
  mode: AvatarRenderMode;
  presetId?: AvatarPresetId;
  assetUrl?: string | null;
  primaryColor?: string;
}

export interface ZoriaAvatarProps extends Omit<AvatarVisualConfig, 'mode'> {
  mode?: AvatarRenderMode;
  state?: AvatarBaseState;
  interactionCode?: AvatarInteractionCode | null;
  interactive?: boolean;
  alt?: string;
  className?: string;
  onInteractionEnd?: (code: AvatarInteractionCode) => void;
  onInteract?: (code: AvatarInteractionCode) => void;
}
