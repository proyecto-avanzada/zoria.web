import React, { useEffect, useMemo, useRef, useState } from 'react';
import './avatarAnimations.css';
import {
  AVATAR_BASE_STATES,
  AVATAR_INTERACTION_CATALOG,
  AVATAR_MODEL_ASSETS,
  AVATAR_PRESET_ASSETS,
  AVATAR_PRESET_THEMES,
  DEFAULT_AVATAR_PRESET,
  DEFAULT_AVATAR_PRIMARY_COLOR,
  getAvatarStateEntry,
} from './interactionCatalog';
import { ZoriaAvatarCanvas } from './ZoriaAvatarCanvas';
import type {
  AvatarAccent,
  AvatarInteractionCode,
  AvatarPresetId,
  AvatarStateCode,
  ZoriaAvatarProps,
} from './types';

const CLICK_INTERACTION_CYCLE: readonly AvatarInteractionCode[] = [
  'saludo_entusiasta',
  'guino_complice',
  'celebracion_logro',
  'corazon_agradecimiento',
  'sorpresa_positiva',
  'despedida_alegre',
] as const;

const SAFE_HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const SAFE_DATA_IMAGE_PATTERN =
  /^data:image\/(png|jpe?g|webp|gif|avif|bmp)(?:;[a-z0-9-]+=[a-z0-9-]+)*(?:;base64)?,\S+$/i;
const MAX_TILT_DEGREES = 6.5;

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function hasControlChars(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

function resolvePrimaryColor(color?: string): string {
  if (color && SAFE_HEX_COLOR_PATTERN.test(color.trim())) {
    return color.trim();
  }
  return DEFAULT_AVATAR_PRIMARY_COLOR;
}

function hexToRgb(hex: string): RgbColor {
  const normalized = hex.replace('#', '');
  const expanded =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized;

  const value = Number.parseInt(expanded, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function rgba(rgb: RgbColor, alpha: number): string {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

/**
 * Valida defensivamente `assetUrl` aceptando únicamente:
 * - `https:` / `http:`
 * - rutas relativas simples que inicien con `/` (rechaza `//` y `/\`)
 * - URIs `data:image/` raster (rechaza `javascript:`, `data:text/html`, `data:image/svg+xml`, etc.)
 */
export function sanitizeAvatarAssetUrl(
  value?: string | null,
): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0 || hasControlChars(trimmed)) {
    return null;
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      return null;
    }
    return trimmed;
  }

  if (/^data:/i.test(trimmed)) {
    return SAFE_DATA_IMAGE_PATTERN.test(trimmed) ? trimmed : null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface AccentOverlayProps {
  accent: AvatarAccent;
  primaryColor: string;
  cornerOnly?: boolean;
}

function SparkleIcon({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2Z" />
    </svg>
  );
}

function AccentOverlay({
  accent,
  primaryColor,
  cornerOnly = false,
}: AccentOverlayProps) {
  if (accent === 'none') {
    return null;
  }

  if (accent === 'pulse_ring') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-pulse pointer-events-none absolute inset-0 rounded-[32px]"
        style={{
          boxShadow: `inset 0 0 0 1.5px ${primaryColor}`,
        }}
      />
    );
  }

  if (accent === 'dots') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-4 z-30 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 shadow-lg ring-1 ring-slate-200/90 backdrop-blur-sm"
      >
        <span
          className="zoria-accent-dot h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-dot h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-dot h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
      </span>
    );
  }

  if (accent === 'sound_wave') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-4 z-30 flex h-9 items-end gap-1 rounded-full bg-white/95 px-3 py-2 shadow-lg ring-1 ring-slate-200/90 backdrop-blur-sm"
      >
        <span
          className="zoria-accent-bar h-3.5 w-1.5 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-bar h-5 w-1.5 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-bar h-3 w-1.5 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-bar h-4 w-1.5 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
      </span>
    );
  }

  if (accent === 'heart') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30"
      >
        <span className="zoria-accent-float absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-rose-500 shadow-lg ring-1 ring-rose-200/90 backdrop-blur-sm">
          <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24">
            <path d="M12 21s-7.2-4.6-9.5-8.9C.7 8.7 2.5 5 6.3 5c2.2 0 3.7 1.2 4.7 2.6C12 6.2 13.5 5 15.7 5c3.8 0 5.6 3.7 3.8 7.1C19.2 16.4 12 21 12 21Z" />
          </svg>
        </span>
        <span
          className={
            cornerOnly
              ? 'zoria-accent-float-secondary absolute top-4 left-4 text-rose-400'
              : 'zoria-accent-float-secondary absolute top-14 left-5 text-rose-400'
          }
        >
          <svg className="h-5 w-5 fill-current drop-shadow" viewBox="0 0 24 24">
            <path d="M12 21s-7.2-4.6-9.5-8.9C.7 8.7 2.5 5 6.3 5c2.2 0 3.7 1.2 4.7 2.6C12 6.2 13.5 5 15.7 5c3.8 0 5.6 3.7 3.8 7.1C19.2 16.4 12 21 12 21Z" />
          </svg>
        </span>
        <span
          className={
            cornerOnly
              ? 'zoria-accent-float-tertiary absolute top-16 right-4 text-pink-400'
              : 'zoria-accent-float-tertiary absolute top-20 right-7 text-pink-400'
          }
        >
          <svg className="h-4 w-4 fill-current drop-shadow" viewBox="0 0 24 24">
            <path d="M12 21s-7.2-4.6-9.5-8.9C.7 8.7 2.5 5 6.3 5c2.2 0 3.7 1.2 4.7 2.6C12 6.2 13.5 5 15.7 5c3.8 0 5.6 3.7 3.8 7.1C19.2 16.4 12 21 12 21Z" />
          </svg>
        </span>
      </span>
    );
  }

  if (accent === 'confetti') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30"
      >
        <span className="zoria-accent-float absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-amber-500 shadow-lg ring-1 ring-amber-200 backdrop-blur-sm">
          <SparkleIcon className="h-6 w-6" />
        </span>
        <span
          className={
            cornerOnly
              ? 'zoria-accent-float-secondary absolute top-4 left-4 text-emerald-500'
              : 'zoria-accent-float-secondary absolute top-6 left-5 text-emerald-500'
          }
        >
          <SparkleIcon className="h-5 w-5 drop-shadow" />
        </span>
        <span
          className={
            cornerOnly
              ? 'zoria-accent-float-tertiary absolute top-14 left-4 h-2.5 w-2.5 rounded-full bg-amber-400 shadow'
              : 'zoria-accent-float-tertiary absolute top-20 left-8 h-3 w-3 rounded-full bg-amber-400 shadow'
          }
        />
        <span
          className={
            cornerOnly
              ? 'zoria-accent-float-secondary absolute top-16 right-4 h-2.5 w-2.5 rounded-sm shadow'
              : 'zoria-accent-float-secondary absolute top-24 right-7 h-3 w-3 rounded-sm shadow'
          }
          style={{ backgroundColor: primaryColor }}
        />
        {!cornerOnly && (
          <span className="zoria-accent-float-tertiary absolute top-14 right-16 h-2.5 w-2.5 rounded-full bg-rose-400 shadow" />
        )}
      </span>
    );
  }

  if (accent === 'stars' || accent === 'bye_sparkle' || accent === 'spark' || accent === 'hover_glow') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30"
      >
        <span
          className="zoria-accent-float absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 shadow-lg ring-1 ring-slate-200/90 backdrop-blur-sm"
          style={{ color: primaryColor }}
        >
          <SparkleIcon className="h-6 w-6" />
        </span>
        {(accent === 'stars' || accent === 'bye_sparkle') && (
          <>
            <span
              className={
                cornerOnly
                  ? 'zoria-accent-float-secondary absolute top-4 left-4 drop-shadow'
                  : 'zoria-accent-float-secondary absolute top-10 left-5 drop-shadow'
              }
              style={{ color: accent === 'stars' ? '#F59E0B' : primaryColor }}
            >
              <SparkleIcon className="h-5 w-5" />
            </span>
            <span
              className={
                cornerOnly
                  ? 'zoria-accent-float-tertiary absolute top-16 right-4 drop-shadow'
                  : 'zoria-accent-float-tertiary absolute top-20 right-9 drop-shadow'
              }
              style={{ color: accent === 'stars' ? primaryColor : '#38BDF8' }}
            >
              <SparkleIcon className="h-4 w-4" />
            </span>
          </>
        )}
      </span>
    );
  }

  if (accent === 'question') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-float pointer-events-none absolute top-4 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/95 text-lg font-bold shadow-lg ring-1 ring-slate-200/90 backdrop-blur-sm"
        style={{ color: primaryColor }}
      >
        ?
      </span>
    );
  }

  if (accent === 'check') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-float pointer-events-none absolute top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg ring-2 ring-white"
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
        >
          <path
            d="M4.5 10.5l3.5 3.5 7.5-7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  if (accent === 'arrow_card') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-float pointer-events-none absolute top-4 right-4 z-30 flex items-center gap-1.5 rounded-2xl bg-white/95 px-3 py-2 text-xs font-semibold shadow-lg ring-1 ring-slate-200/90 backdrop-blur-sm"
        style={{ color: primaryColor }}
      >
        <svg
          className="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
        <span>Contacto</span>
      </span>
    );
  }

  if (accent === 'badge') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30"
      >
        <span
          className="zoria-accent-float absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg ring-2 ring-white"
          style={{ backgroundColor: primaryColor }}
        >
          <SparkleIcon className="h-5 w-5" />
        </span>
        {!cornerOnly && <span className="zoria-accent-sheen absolute inset-0" />}
      </span>
    );
  }

  if (accent === 'warm_halo') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30"
      >
        <span className="zoria-accent-pulse absolute inset-1 rounded-[30px] border-2 border-amber-300/90 shadow-[inset_0_0_28px_rgba(251,191,36,0.35)]" />
        <span className="zoria-accent-float absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-amber-50/95 text-amber-500 shadow-lg ring-1 ring-amber-200">
          <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
            <path d="M12 21s-7.2-4.6-9.5-8.9C.7 8.7 2.5 5 6.3 5c2.2 0 3.7 1.2 4.7 2.6C12 6.2 13.5 5 15.7 5c3.8 0 5.6 3.7 3.8 7.1C19.2 16.4 12 21 12 21Z" />
          </svg>
        </span>
      </span>
    );
  }

  if (accent === 'wave_hand') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30"
      >
        <span
          className="zoria-accent-float absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-2 text-xs font-semibold shadow-lg ring-1 ring-slate-200/90 backdrop-blur-sm"
          style={{ color: primaryColor }}
        >
          <svg
            className="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3v3" />
            <path d="M5.6 5.6l2.1 2.1" />
            <path d="M18.4 5.6l-2.1 2.1" />
            <path d="M7 14a5 5 0 0 1 10 0" />
            <path d="M4 18h16" />
          </svg>
          <span>¡Hola!</span>
        </span>
        <span
          className={
            cornerOnly
              ? 'zoria-accent-float-secondary absolute top-4 left-4 drop-shadow'
              : 'zoria-accent-float-secondary absolute top-14 left-5 drop-shadow'
          }
          style={{ color: primaryColor }}
        >
          <SparkleIcon className="h-5 w-5" />
        </span>
      </span>
    );
  }

  return null;
}

interface PresetFallbackBadgeProps {
  presetLabel: string;
  primaryColor: string;
  primaryRgb: RgbColor;
}

function PresetFallbackBadge({
  presetLabel,
  primaryColor,
  primaryRgb,
}: PresetFallbackBadgeProps) {
  return (
    <div
      data-avatar-fallback="true"
      className="flex h-[74%] w-[68%] flex-col items-center justify-center rounded-[28px] border border-white/70 px-4 text-center shadow-xl backdrop-blur-md"
      style={{
        background: `linear-gradient(155deg, rgba(255,255,255,0.92) 0%, ${rgba(primaryRgb, 0.14)} 100%)`,
      }}
    >
      <span
        className="flex h-20 w-20 items-center justify-center rounded-full text-3xl font-semibold text-white shadow-lg"
        style={{
          background: `linear-gradient(135deg, ${primaryColor} 0%, ${rgba(primaryRgb, 0.72)} 100%)`,
        }}
      >
        Z
      </span>
      <span className="mt-4 text-sm font-semibold text-slate-900">
        ZORIA
      </span>
      <span className="mt-1 text-xs font-medium text-slate-600">
        Perfil {presetLabel}
      </span>
    </div>
  );
}

interface TransientState {
  code: AvatarInteractionCode;
  token: number;
  source: 'interactive';
}

export function ZoriaAvatar({
  mode,
  presetId = DEFAULT_AVATAR_PRESET,
  assetUrl = null,
  primaryColor,
  state = 'espera_viva',
  interactionCode = null,
  interactionKey,
  interactive = false,
  alt = 'Avatar virtual de ZORIA',
  className = '',
  onInteractionEnd,
  onInteract,
}: ZoriaAvatarProps) {
  const figureRef = useRef<HTMLElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const onInteractionEndRef = useRef(onInteractionEnd);
  useEffect(() => {
    onInteractionEndRef.current = onInteractionEnd;
  }, [onInteractionEnd]);

  const safeColor = useMemo(
    () => resolvePrimaryColor(primaryColor),
    [primaryColor],
  );
  const primaryRgb = useMemo(() => hexToRgb(safeColor), [safeColor]);
  const safeAssetUrl = useMemo(() => sanitizeAvatarAssetUrl(assetUrl), [assetUrl]);
  const theme = AVATAR_PRESET_THEMES[presetId];
  const presetModelUrl = AVATAR_MODEL_ASSETS[presetId];
  const presetImageSrc = AVATAR_PRESET_ASSETS[presetId];

  const externalTriggerSignature = interactionCode
    ? `${interactionCode}::${interactionKey === undefined ? '' : String(interactionKey)}`
    : null;

  const [clickIndex, setClickIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [prevAssetUrl, setPrevAssetUrl] = useState<string | null>(safeAssetUrl);
  const [model3dFailed, setModel3dFailed] = useState(false);
  const [model3dReady, setModel3dReady] = useState(false);
  const [prevModelUrl, setPrevModelUrl] = useState<string>(presetModelUrl);
  const [prevResolvedMode, setPrevResolvedMode] = useState<'preset' | 'image'>('preset');
  const [presetImageFailed, setPresetImageFailed] = useState(false);
  const [prevPresetId, setPrevPresetId] = useState<AvatarPresetId>(presetId);
  const [endedExternalSignature, setEndedExternalSignature] = useState<
    string | null
  >(null);
  const [localInteraction, setLocalInteraction] =
    useState<TransientState | null>(null);
  const [prevExternalSignature, setPrevExternalSignature] = useState<
    string | null
  >(externalTriggerSignature);

  // Reiniciar estado de error cuando cambia `assetUrl` sin desmontar el componente.
  if (safeAssetUrl !== prevAssetUrl) {
    setPrevAssetUrl(safeAssetUrl);
    setImageFailed(false);
  }

  // Reiniciar estado de carga 3D cuando cambia el modelo `.glb` del preset.
  if (presetModelUrl !== prevModelUrl) {
    setPrevModelUrl(presetModelUrl);
    setModel3dFailed(false);
    setModel3dReady(false);
  }

  // Reiniciar estado de fallback del preset si cambia el personaje seleccionado.
  if (presetId !== prevPresetId) {
    setPrevPresetId(presetId);
    setPresetImageFailed(false);
  }

  // Reiniciar interacción externa al cambiar `interactionCode` o `interactionKey`
  // para reproducir animaciones consecutivas idénticas desde el fotograma inicial.
  if (externalTriggerSignature !== prevExternalSignature) {
    setPrevExternalSignature(externalTriggerSignature);
    setEndedExternalSignature(null);
    if (externalTriggerSignature !== null) {
      setLocalInteraction(null);
    }
  }

  const resolvedMode =
    safeAssetUrl && !imageFailed && (mode === 'image' || mode === undefined)
      ? 'image'
      : 'preset';

  // Reiniciar indicador de carga 3D al salir de modo preset para que el remonte muestre el spinner limpio.
  if (resolvedMode !== prevResolvedMode) {
    setPrevResolvedMode(resolvedMode);
    if (resolvedMode === 'image') {
      setModel3dReady(false);
    }
  }

  const useWebGL3d = resolvedMode === 'preset' && !model3dFailed;

  const activeExternalCode =
    interactionCode && externalTriggerSignature !== endedExternalSignature
      ? interactionCode
      : null;

  const activeInteraction: AvatarInteractionCode | null =
    localInteraction?.code ?? activeExternalCode;

  const activeCode: AvatarStateCode = activeInteraction ?? state;
  const activeEntry = getAvatarStateEntry(activeCode);
  const activeInteractionToken = localInteraction
    ? `local-${localInteraction.code}-${localInteraction.token}`
    : activeExternalCode && externalTriggerSignature
      ? `ext-${externalTriggerSignature}`
      : null;
  const animationKey = activeInteractionToken ?? `base-${state}`;

  const localInteractionRef = useRef<TransientState | null>(localInteraction);
  const externalSignatureRef = useRef<string | null>(externalTriggerSignature);
  useEffect(() => {
    localInteractionRef.current = localInteraction;
  }, [localInteraction]);
  useEffect(() => {
    externalSignatureRef.current = externalTriggerSignature;
  }, [externalTriggerSignature]);

  useEffect(() => {
    // En modo WebGL 3D, `ZoriaAvatarCanvas` gestiona el ciclo real del clip (.glb)
    // mediante el evento `finished` del `AnimationMixer` y su timer de respaldo.
    if (useWebGL3d) {
      return undefined;
    }

    if (localInteraction) {
      const duration =
        AVATAR_INTERACTION_CATALOG[localInteraction.code].durationMs;
      const timer = window.setTimeout(() => {
        const finishedCode = localInteraction.code;
        setLocalInteraction(null);
        onInteractionEndRef.current?.(finishedCode);
      }, duration);

      return () => {
        window.clearTimeout(timer);
      };
    }

    if (activeExternalCode && externalTriggerSignature) {
      const duration =
        AVATAR_INTERACTION_CATALOG[activeExternalCode].durationMs;
      const finishedSignature = externalTriggerSignature;
      const finishedCode = activeExternalCode;
      const timer = window.setTimeout(() => {
        setEndedExternalSignature(finishedSignature);
        onInteractionEndRef.current?.(finishedCode);
      }, duration);

      return () => {
        window.clearTimeout(timer);
      };
    }

    return undefined;
  }, [activeExternalCode, externalTriggerSignature, localInteraction, useWebGL3d]);

  const handleCanvasInteractionEnd = (finishedCode: AvatarInteractionCode) => {
    if (localInteractionRef.current) {
      setLocalInteraction(null);
    } else if (externalSignatureRef.current) {
      setEndedExternalSignature(externalSignatureRef.current);
    }
    onInteractionEndRef.current?.(finishedCode);
  };

  const handleCanvasReady = () => {
    setModel3dReady(true);
  };

  const handleCanvasError = () => {
    setModel3dFailed(true);
    setModel3dReady(false);
  };

  const triggerInteractiveAnimation = (code: AvatarInteractionCode) => {
    setLocalInteraction((current) => ({
      code,
      token: (current?.token ?? 0) + 1,
      source: 'interactive',
    }));
    onInteract?.(code);
  };

  const resetTilt = () => {
    const figureNode = figureRef.current;
    const tiltNode = tiltRef.current;
    if (figureNode) {
      figureNode.style.setProperty('--zoria-glow-x', '50%');
      figureNode.style.setProperty('--zoria-glow-y', '32%');
    }
    if (tiltNode) {
      tiltNode.style.transform = '';
    }
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLElement>) => {
    if (!interactive || event.pointerType === 'touch') {
      return;
    }
    if (localInteraction && localInteraction.code !== 'micro_reaccion_hover') {
      return;
    }
    triggerInteractiveAnimation('micro_reaccion_hover');
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    if (!interactive || prefersReducedMotion()) {
      return;
    }
    const figureNode = figureRef.current;
    if (!figureNode) {
      return;
    }
    const rect = figureNode.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const nx = Math.max(
      -1,
      Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1),
    );
    const ny = Math.max(
      -1,
      Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1),
    );

    const glowX = `${(50 + nx * 24).toFixed(1)}%`;
    const glowY = `${(32 + ny * 18).toFixed(1)}%`;
    figureNode.style.setProperty('--zoria-glow-x', glowX);
    figureNode.style.setProperty('--zoria-glow-y', glowY);

    if (useWebGL3d) {
      return;
    }

    const tiltNode = tiltRef.current;
    if (!tiltNode) {
      return;
    }
    const tiltX = (-ny * MAX_TILT_DEGREES).toFixed(2);
    const tiltY = (nx * MAX_TILT_DEGREES).toFixed(2);

    // El tilt 3D vive exclusivamente en `.zoria-avatar-tilt` para jamás pisar los @keyframes de `.zoria-avatar-stage`.
    tiltNode.style.transform = `perspective(960px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
  };

  const handleMouseLeave = () => {
    resetTilt();
  };

  const handleClick = () => {
    if (!interactive) {
      return;
    }
    const nextCode =
      CLICK_INTERACTION_CYCLE[clickIndex % CLICK_INTERACTION_CYCLE.length];
    setClickIndex((current) => (current + 1) % CLICK_INTERACTION_CYCLE.length);
    triggerInteractiveAnimation(nextCode);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!interactive) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
  };

  const baseEntry = AVATAR_BASE_STATES[state];
  const figureStyle = {
    '--zoria-primary': safeColor,
    '--zoria-primary-soft': rgba(primaryRgb, 0.16),
    '--zoria-primary-mid': rgba(primaryRgb, 0.34),
    '--zoria-primary-strong': rgba(primaryRgb, 0.56),
    '--zoria-surface': theme.surfaceColor,
    '--zoria-glow-x': '50%',
    '--zoria-glow-y': '32%',
    background: `radial-gradient(circle at var(--zoria-glow-x) var(--zoria-glow-y), #FFFFFF 0%, ${theme.surfaceColor} 46%, ${rgba(primaryRgb, 0.16)} 100%)`,
    boxShadow: `0 22px 48px -26px ${rgba(primaryRgb, 0.42)}, inset 0 1px 0 rgba(255,255,255,0.9), inset 0 0 0 1px ${rgba(primaryRgb, 0.16)}`,
  } as React.CSSProperties;

  return (
    <figure
      ref={figureRef}
      className={[
        'zoria-avatar-figure relative mx-auto flex aspect-[3/4] w-full max-w-[260px] flex-col items-center justify-end overflow-hidden rounded-[32px] p-2 select-none sm:max-w-[300px] lg:max-w-[330px]',
        activeEntry.animationClass,
        useWebGL3d ? 'zoria-avatar--webgl-3d' : '',
        interactive
          ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={figureStyle}
      data-avatar-state={activeCode}
      data-base-state={state}
      data-interaction={activeInteraction ?? ''}
      data-interaction-key={
        interactionKey !== undefined ? String(interactionKey) : ''
      }
      data-preset={presetId}
      data-mode={resolvedMode}
      data-interactive={interactive ? 'true' : 'false'}
      data-render-engine={
        resolvedMode === 'image'
          ? 'custom-image'
          : useWebGL3d
            ? 'webgl-3d'
            : presetImageFailed
              ? 'studio-fallback'
              : 'studio-3d-render'
      }
      role={interactive ? 'button' : 'img'}
      tabIndex={interactive ? 0 : undefined}
      aria-label={
        interactive
          ? `${alt}. Estado actual: ${activeEntry.label}. Activa para interactuar.`
          : `${alt}. Estado actual: ${activeEntry.label}.`
      }
      onPointerEnter={interactive ? handlePointerEnter : undefined}
      onMouseMove={interactive ? handleMouseMove : undefined}
      onMouseLeave={interactive ? handleMouseLeave : undefined}
      onClick={interactive ? handleClick : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
    >
      {/* Luz volumétrica de estudio y halo de marca */}
      <span
        key={`aura-${animationKey}`}
        aria-hidden="true"
        className="zoria-avatar-aura pointer-events-none absolute top-[10%] left-1/2 h-[64%] w-[82%] -translate-x-1/2 rounded-full blur-2xl"
        style={{
          background: `radial-gradient(circle, ${rgba(primaryRgb, 0.36)} 0%, ${rgba(primaryRgb, 0.12)} 54%, transparent 78%)`,
        }}
      />

      {/* Partículas sutiles de profundidad en escena */}
      <span
        key={`particles-${animationKey}`}
        aria-hidden="true"
        className="zoria-avatar-particles pointer-events-none absolute inset-0 overflow-hidden"
      >
        <span
          className="zoria-particle zoria-particle--1"
          style={{ backgroundColor: rgba(primaryRgb, 0.5) }}
        />
        <span
          className="zoria-particle zoria-particle--2"
          style={{ backgroundColor: theme.accentGlowColor }}
        />
        <span
          className="zoria-particle zoria-particle--3"
          style={{ backgroundColor: rgba(primaryRgb, 0.4) }}
        />
        <span
          className="zoria-particle zoria-particle--4"
          style={{ backgroundColor: '#FFFFFF' }}
        />
        <span
          className="zoria-particle zoria-particle--5"
          style={{ backgroundColor: theme.accentGlowColor }}
        />
      </span>

      {/* Plano de suelo 3D con elipse de marca y sombra de contacto */}
      <span
        key={`floor-${animationKey}`}
        aria-hidden="true"
        className="zoria-avatar-floor pointer-events-none absolute right-0 bottom-[9.2%] left-0 flex flex-col items-center justify-end"
      >
        <span
          className="zoria-avatar-floor-ring h-6 w-[58%] rounded-[50%] border"
          style={{
            borderColor: rgba(primaryRgb, 0.34),
            background: `radial-gradient(ellipse at center, ${rgba(primaryRgb, 0.24)} 0%, ${rgba(primaryRgb, 0.06)} 62%, transparent 80%)`,
          }}
        />
        <span className="zoria-avatar-shadow -mt-4 h-3.5 w-[34%] rounded-[50%] bg-slate-900/25 blur-md" />
      </span>

      {/* Halo de estado e interacción (solo opacity/brillo en reduced-motion) */}
      <span
        key={`ring-${animationKey}`}
        aria-hidden="true"
        className="zoria-avatar-state-flash pointer-events-none absolute inset-0 z-20 rounded-[32px]"
        style={{
          boxShadow: activeInteraction
            ? `inset 0 0 0 2px ${rgba(primaryRgb, 0.45)}, inset 0 0 38px ${rgba(primaryRgb, 0.22)}`
            : 'none',
        }}
      />

      <AccentOverlay
        key={`accent-${animationKey}`}
        accent={activeEntry.accent}
        primaryColor={safeColor}
        cornerOnly={useWebGL3d}
      />

      {/* Wrapper dedicado exclusivamente al tilt 3D del cursor (sin @keyframes en modo 2D) */}
      <div
        ref={tiltRef}
        className="zoria-avatar-tilt relative z-10 flex h-full w-full items-end justify-center"
      >
        {/* Escenario interno dedicado a los @keyframes 2D o al lienzo WebGL 3D */}
        <div
          key={useWebGL3d ? 'webgl-stage' : animationKey}
          className={
            useWebGL3d
              ? 'zoria-avatar-stage relative flex h-full w-full items-center justify-center'
              : 'zoria-avatar-stage flex h-full w-full items-end justify-center pt-[6%] pb-[7.5%]'
          }
        >
          {resolvedMode === 'image' && safeAssetUrl ? (
            <img
              src={safeAssetUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="zoria-avatar-media max-h-[94%] max-w-[94%] rounded-2xl object-contain object-bottom"
              style={{
                filter: `drop-shadow(0 16px 24px rgba(15, 23, 42, 0.18)) drop-shadow(0 0 14px ${rgba(primaryRgb, 0.16)})`,
              }}
              onError={() => setImageFailed(true)}
            />
          ) : useWebGL3d ? (
            <>
              <ZoriaAvatarCanvas
                modelUrl={presetModelUrl}
                presetId={presetId}
                primaryColor={safeColor}
                baseState={state}
                interactionCode={activeInteraction}
                interactionToken={activeInteractionToken}
                interactive={interactive}
                onInteractionEnd={handleCanvasInteractionEnd}
                onLoadReady={handleCanvasReady}
                onLoadError={handleCanvasError}
              />
              {!model3dReady && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm ring-1 ring-slate-200/80 backdrop-blur-sm">
                    <span
                      className="h-2 w-2 animate-pulse rounded-full"
                      style={{ backgroundColor: safeColor }}
                    />
                    Cargando modelo 3D...
                  </span>
                </div>
              )}
            </>
          ) : presetImageFailed ? (
            <div className="flex h-full w-full items-center justify-center">
              <PresetFallbackBadge
                presetLabel={theme.label}
                primaryColor={safeColor}
                primaryRgb={primaryRgb}
              />
            </div>
          ) : (
            <img
              src={presetImageSrc}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="zoria-avatar-media h-full w-full object-contain object-bottom"
              style={{
                filter: `drop-shadow(0 14px 20px rgba(15, 23, 42, 0.18)) drop-shadow(0 0 18px ${rgba(primaryRgb, 0.22)})`,
              }}
              onError={() => setPresetImageFailed(true)}
            />
          )}
        </div>
      </div>

      {/* Etiqueta discreta inferior con brillo sutil de estado */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-slate-700 shadow-sm ring-1 ring-slate-200/80 backdrop-blur-sm"
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: safeColor }}
        />
        <span>{activeEntry.label}</span>
      </span>

      <figcaption className="sr-only" aria-live="polite">
        {activeInteraction
          ? `${activeEntry.label} (estado base: ${baseEntry.label})`
          : activeEntry.label}
      </figcaption>
    </figure>
  );
}
