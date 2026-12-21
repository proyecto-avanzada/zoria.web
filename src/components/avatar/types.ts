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
  accentGlowColor: string;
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
  /**
   * Interacción transitoria del catálogo de 12 animaciones alegres.
   * Recomendación: limpiar este valor (a `null`) en el padre al recibir `onInteractionEnd`
   * cuando se administre una interacción puntual.
   */
  interactionCode?: AvatarInteractionCode | null;
  /**
   * Clave opcional de disparo para repetir la misma `interactionCode` de forma consecutiva
   * sin necesidad de limpiarla previamente (por ejemplo, un contador incremental o timestamp).
   */
  interactionKey?: string | number;
  interactive?: boolean;
  alt?: string;
  className?: string;
  /**
   * Se invoca al finalizar la duración de la interacción activa.
   * Úsalo en el componente padre para restablecer `interactionCode` a `null`.
   */
  onInteractionEnd?: (code: AvatarInteractionCode) => void;
  onInteract?: (code: AvatarInteractionCode) => void;
}
