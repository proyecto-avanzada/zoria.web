import React, { useEffect, useMemo, useState } from 'react';
import './avatarAnimations.css';
import {
  AVATAR_BASE_STATES,
  AVATAR_INTERACTION_CATALOG,
  AVATAR_PRESET_THEMES,
  DEFAULT_AVATAR_PRESET,
  DEFAULT_AVATAR_PRIMARY_COLOR,
  getAvatarStateEntry,
} from './interactionCatalog';
import type {
  AvatarAccent,
  AvatarExpression,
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

function resolvePrimaryColor(color?: string): string {
  if (color && SAFE_HEX_COLOR_PATTERN.test(color.trim())) {
    return color.trim();
  }
  return DEFAULT_AVATAR_PRIMARY_COLOR;
}

interface FacialFeaturesProps {
  expression: AvatarExpression;
  primaryColor: string;
  hairColor: string;
}

function FacialFeatures({
  expression,
  primaryColor,
  hairColor,
}: FacialFeaturesProps) {
  const isWinking = expression === 'winking';
  const isHappyEyes =
    expression === 'celebrating' ||
    expression === 'happy' ||
    expression === 'grateful';
  const isSurprised = expression === 'surprised';
  const isThinking = expression === 'thinking' || expression === 'curious';
  const isEmpathetic = expression === 'empathetic';

  return (
    <g>
      {/* Mejillas suaves */}
      <ellipse cx="89" cy="95" rx="7" ry="4" fill="#FB7185" opacity="0.28" />
      <ellipse cx="131" cy="95" rx="7" ry="4" fill="#FB7185" opacity="0.28" />

      {/* Cejas expresivas */}
      <path
        d={isSurprised ? 'M88 73 Q95 67 102 72' : 'M88 77 Q95 73 102 76'}
        stroke={hairColor}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={
          isThinking
            ? 'M118 74 Q125 68 132 75'
            : isSurprised
              ? 'M118 72 Q125 67 132 73'
              : 'M118 76 Q125 73 132 77'
        }
        stroke={hairColor}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />

      {/* Ojo izquierdo */}
      {isHappyEyes ? (
        <path
          d="M89 86 Q95 79 101 86"
          stroke="#1E293B"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <g>
          <circle cx="95" cy="85" r={isSurprised ? 5.2 : 4.4} fill="#1E293B" />
          <circle cx="96.5" cy="83.4" r="1.5" fill="#FFFFFF" />
        </g>
      )}

      {/* Ojo derecho */}
      {isWinking || isHappyEyes ? (
        <path
          d="M119 86 Q125 79 131 86"
          stroke="#1E293B"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <g>
          <circle cx="125" cy="85" r={isSurprised ? 5.2 : 4.4} fill="#1E293B" />
          <circle cx="126.5" cy="83.4" r="1.5" fill="#FFFFFF" />
        </g>
      )}

      {/* Boca expresiva */}
      {isSurprised ? (
        <ellipse
          className="zoria-avatar-mouth"
          cx="110"
          cy="103"
          rx="6"
          ry="7"
          fill="#9F1239"
        />
      ) : expression === 'celebrating' || expression === 'happy' ? (
        <g className="zoria-avatar-mouth">
          <path
            d="M97 99 Q110 114 123 99 Z"
            fill="#9F1239"
            stroke="#9F1239"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M100 100 Q110 104 120 100" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      ) : isThinking ? (
        <path
          className="zoria-avatar-mouth"
          d="M103 103 Q110 101 116 104"
          stroke="#1E293B"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
      ) : isEmpathetic ? (
        <path
          className="zoria-avatar-mouth"
          d="M100 102 Q110 108 120 102"
          stroke={primaryColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <path
          className="zoria-avatar-mouth"
          d="M99 100 Q110 110 121 100"
          stroke="#1E293B"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </g>
  );
}

interface PresetBodyDetailsProps {
  presetId: AvatarPresetId;
  primaryColor: string;
  secondaryColor: string;
}

function PresetBodyDetails({
  presetId,
  primaryColor,
  secondaryColor,
}: PresetBodyDetailsProps) {
  if (presetId === 'executive') {
    return (
      <g>
        <path d="M88 128 L110 156 L132 128 L126 196 L94 196 Z" fill="#FFFFFF" />
        <path
          d="M106 134 L114 134 L116 178 L110 186 L104 178 Z"
          fill={secondaryColor}
        />
        <path
          d="M84 128 L106 168 L94 196 L76 196 Z"
          fill={primaryColor}
          opacity="0.92"
        />
        <path
          d="M136 128 L114 168 L126 196 L144 196 Z"
          fill={primaryColor}
          opacity="0.92"
        />
      </g>
    );
  }

  if (presetId === 'tech') {
    return (
      <g>
        <circle cx="110" cy="160" r="14" fill={secondaryColor} opacity="0.22" />
        <circle cx="110" cy="160" r="8" fill="#FFFFFF" opacity="0.9" />
        <circle cx="110" cy="160" r="4" fill={primaryColor} />
        <path
          d="M82 142 L98 142 M122 142 L138 142"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
        />
      </g>
    );
  }

  if (presetId === 'minimal') {
    return (
      <g>
        <rect
          x="99"
          y="148"
          width="22"
          height="22"
          rx="11"
          fill="#FFFFFF"
          opacity="0.88"
        />
        <circle cx="110" cy="159" r="5" fill={secondaryColor} />
      </g>
    );
  }

  return (
    <g>
      <path
        d="M82 128 Q110 148 138 128 L136 139 Q110 158 84 139 Z"
        fill={secondaryColor}
      />
      <circle cx="110" cy="166" r="6" fill="#FFFFFF" opacity="0.85" />
    </g>
  );
}

interface AccentOverlayProps {
  accent: AvatarAccent;
  primaryColor: string;
}

function AccentOverlay({ accent, primaryColor }: AccentOverlayProps) {
  if (accent === 'none') {
    return null;
  }

  if (accent === 'pulse_ring') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-pulse pointer-events-none absolute inset-2 rounded-full border-2"
        style={{ borderColor: primaryColor }}
      />
    );
  }

  if (accent === 'dots') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 shadow-sm ring-1 ring-slate-200"
      >
        <span
          className="zoria-accent-dot h-2 w-2 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-dot h-2 w-2 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-dot h-2 w-2 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
      </span>
    );
  }

  if (accent === 'sound_wave') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 flex h-7 items-end gap-1 rounded-full bg-white/95 px-2.5 py-1.5 shadow-sm ring-1 ring-slate-200"
      >
        <span
          className="zoria-accent-bar h-3 w-1 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-bar h-4 w-1 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
        <span
          className="zoria-accent-bar h-2.5 w-1 rounded-full"
          style={{ backgroundColor: primaryColor }}
        />
      </span>
    );
  }

  if (accent === 'heart') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-float pointer-events-none absolute top-3 right-4 text-rose-500"
      >
        <svg className="h-7 w-7 fill-current drop-shadow-sm" viewBox="0 0 24 24">
          <path d="M12 21s-7.2-4.6-9.5-8.9C.7 8.7 2.5 5 6.3 5c2.2 0 3.7 1.2 4.7 2.6C12 6.2 13.5 5 15.7 5c3.8 0 5.6 3.7 3.8 7.1C19.2 16.4 12 21 12 21Z" />
        </svg>
      </span>
    );
  }

  if (accent === 'confetti' || accent === 'stars' || accent === 'bye_sparkle' || accent === 'spark' || accent === 'hover_glow') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-float pointer-events-none absolute top-3 right-4"
        style={{ color: accent === 'confetti' ? '#F59E0B' : primaryColor }}
      >
        <svg className="h-7 w-7 fill-current drop-shadow-sm" viewBox="0 0 24 24">
          <path d="M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2Z" />
        </svg>
      </span>
    );
  }

  if (accent === 'question') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-float pointer-events-none absolute top-3 right-4 flex h-7 w-7 items-center justify-center rounded-full bg-white text-sm font-bold shadow-sm ring-1 ring-slate-200"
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
        className="zoria-accent-float pointer-events-none absolute top-3 right-4 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm"
      >
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M4.5 10.5l3.5 3.5 7.5-7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }

  if (accent === 'arrow_card') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-float pointer-events-none absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200"
        style={{ color: primaryColor }}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
      </span>
    );
  }

  if (accent === 'badge') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-float pointer-events-none absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full text-white shadow-sm"
        style={{ backgroundColor: primaryColor }}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2l2.9 6.2L22 9.2l-5 4.8 1.2 7L12 17.7 5.8 21 7 14 2 9.2l7.1-1L12 2Z" />
        </svg>
      </span>
    );
  }

  if (accent === 'warm_halo') {
    return (
      <span
        aria-hidden="true"
        className="zoria-accent-pulse pointer-events-none absolute inset-1 rounded-full border-4 border-amber-300/60"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="zoria-accent-float pointer-events-none absolute top-3 right-4 flex h-7 w-7 items-center justify-center rounded-full bg-white text-sm font-bold shadow-sm ring-1 ring-slate-200"
      style={{ color: primaryColor }}
    >
      !
    </span>
  );
}

interface TransientState {
  code: AvatarInteractionCode;
  token: number;
  source: 'external' | 'interactive';
}

export function ZoriaAvatar({
  mode,
  presetId = DEFAULT_AVATAR_PRESET,
  assetUrl = null,
  primaryColor,
  state = 'espera_viva',
  interactionCode = null,
  interactive = false,
  alt = 'Avatar virtual de ZORIA',
  className = '',
  onInteractionEnd,
  onInteract,
}: ZoriaAvatarProps) {
  const [clickIndex, setClickIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [endedExternalCode, setEndedExternalCode] =
    useState<AvatarInteractionCode | null>(null);
  const [localInteraction, setLocalInteraction] = useState<TransientState | null>(
    null,
  );
  const [prevPropCode, setPrevPropCode] =
    useState<AvatarInteractionCode | null>(interactionCode);

  if (interactionCode !== prevPropCode) {
    setPrevPropCode(interactionCode);
    setEndedExternalCode(null);
  }

  const safeColor = useMemo(
    () => resolvePrimaryColor(primaryColor),
    [primaryColor],
  );
  const theme = AVATAR_PRESET_THEMES[presetId];

  const resolvedMode =
    assetUrl && !imageFailed && (mode === 'image' || mode === undefined)
      ? 'image'
      : 'preset';

  const activeExternalCode =
    interactionCode && interactionCode !== endedExternalCode
      ? interactionCode
      : null;

  const activeInteraction: AvatarInteractionCode | null =
    localInteraction?.code ?? activeExternalCode;

  const activeCode: AvatarStateCode = activeInteraction ?? state;
  const activeEntry = getAvatarStateEntry(activeCode);
  const animationKey = localInteraction
    ? `local-${localInteraction.code}-${localInteraction.token}`
    : activeExternalCode
      ? `ext-${activeExternalCode}`
      : `base-${state}`;

  useEffect(() => {
    if (localInteraction) {
      const duration = AVATAR_INTERACTION_CATALOG[localInteraction.code].durationMs;
      const timer = window.setTimeout(() => {
        const finishedCode = localInteraction.code;
        setLocalInteraction(null);
        onInteractionEnd?.(finishedCode);
      }, duration);

      return () => {
        window.clearTimeout(timer);
      };
    }

    if (activeExternalCode) {
      const duration = AVATAR_INTERACTION_CATALOG[activeExternalCode].durationMs;
      const timer = window.setTimeout(() => {
        setEndedExternalCode(activeExternalCode);
        onInteractionEnd?.(activeExternalCode);
      }, duration);

      return () => {
        window.clearTimeout(timer);
      };
    }

    return undefined;
  }, [activeExternalCode, localInteraction, onInteractionEnd]);

  const triggerInteractiveAnimation = (code: AvatarInteractionCode) => {
    setLocalInteraction((current) => ({
      code,
      token: (current?.token ?? 0) + 1,
      source: 'interactive',
    }));
    onInteract?.(code);
  };

  const handleMouseEnter = () => {
    if (!interactive) {
      return;
    }
    if (localInteraction && localInteraction.code !== 'micro_reaccion_hover') {
      return;
    }
    triggerInteractiveAnimation('micro_reaccion_hover');
  };

  const handleClick = () => {
    if (!interactive) {
      return;
    }
    const nextCode = CLICK_INTERACTION_CYCLE[clickIndex % CLICK_INTERACTION_CYCLE.length];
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

  return (
    <figure
      className={[
        'zoria-avatar-figure relative mx-auto flex aspect-[11/13] w-full max-w-[260px] items-center justify-center overflow-visible rounded-3xl p-2 select-none sm:max-w-[300px]',
        activeEntry.animationClass,
        interactive ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        background: `radial-gradient(circle at 50% 35%, ${theme.surfaceColor} 0%, #FFFFFF 75%)`,
      }}
      data-avatar-state={activeCode}
      data-base-state={state}
      data-interaction={activeInteraction ?? ''}
      data-preset={presetId}
      data-mode={resolvedMode}
      data-interactive={interactive ? 'true' : 'false'}
      role={interactive ? 'button' : 'img'}
      tabIndex={interactive ? 0 : undefined}
      aria-label={
        interactive
          ? `${alt}. Estado actual: ${activeEntry.label}. Activa para interactuar.`
          : `${alt}. Estado actual: ${activeEntry.label}.`
      }
      onMouseEnter={interactive ? handleMouseEnter : undefined}
      onClick={interactive ? handleClick : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
    >
      <AccentOverlay
        key={`accent-${animationKey}`}
        accent={activeEntry.accent}
        primaryColor={safeColor}
      />

      <div
        key={animationKey}
        className="zoria-avatar-stage flex h-full w-full items-center justify-center"
      >
        {resolvedMode === 'image' && assetUrl ? (
          <img
            src={assetUrl}
            alt={alt}
            className="h-full w-full max-h-full max-w-full rounded-2xl object-contain"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <svg
            viewBox="0 0 220 260"
            className="h-full w-full max-h-full max-w-full overflow-visible"
            aria-hidden="true"
          >
            {/* Sombra de apoyo */}
            <ellipse
              className="zoria-avatar-shadow"
              cx="110"
              cy="242"
              rx="52"
              ry="10"
              fill={safeColor}
              opacity="0.2"
            />

            {/* Piernas y zapatos completos (avatar íntegro en pantalla) */}
            <g>
              <rect x="86" y="192" width="18" height="36" rx="8" fill="#1E293B" />
              <rect x="116" y="192" width="18" height="36" rx="8" fill="#1E293B" />
              <ellipse cx="95" cy="230" rx="14" ry="7" fill={safeColor} />
              <ellipse cx="125" cy="230" rx="14" ry="7" fill={safeColor} />
            </g>

            {/* Brazo izquierdo */}
            <g className="zoria-avatar-arm-left">
              <path
                d="M72 138 Q50 156 54 182"
                stroke={safeColor}
                strokeWidth="16"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="55" cy="184" r="9.5" fill={theme.skinColor} />
            </g>

            {/* Brazo derecho */}
            <g className="zoria-avatar-arm-right">
              <path
                d="M148 138 Q170 156 166 182"
                stroke={safeColor}
                strokeWidth="16"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="165" cy="184" r="9.5" fill={theme.skinColor} />
            </g>

            {/* Torso */}
            <rect
              x="70"
              y="126"
              width="80"
              height="74"
              rx="26"
              fill={safeColor}
            />
            <PresetBodyDetails
              presetId={presetId}
              primaryColor={safeColor}
              secondaryColor={theme.secondaryColor}
            />

            {/* Cuello */}
            <rect
              x="100"
              y="112"
              width="20"
              height="20"
              rx="8"
              fill={theme.skinColor}
            />

            {/* Cabeza y cabello */}
            <g className="zoria-avatar-head">
              {/* Auriculares para preset tecnológico */}
              {presetId === 'tech' && (
                <g>
                  <path
                    d="M66 86 A44 44 0 0 1 154 86"
                    stroke={theme.secondaryColor}
                    strokeWidth="5"
                    fill="none"
                  />
                  <rect
                    x="60"
                    y="78"
                    width="12"
                    height="24"
                    rx="6"
                    fill={theme.secondaryColor}
                  />
                  <rect
                    x="148"
                    y="78"
                    width="12"
                    height="24"
                    rx="6"
                    fill={theme.secondaryColor}
                  />
                </g>
              )}

              {/* Cabello posterior */}
              <path
                d="M68 82 C68 48 152 48 152 82 L152 94 C152 102 146 108 140 108 L80 108 C74 108 68 102 68 94 Z"
                fill={theme.hairColor}
              />

              {/* Rostro */}
              <ellipse cx="110" cy="86" rx="35" ry="34" fill={theme.skinColor} />

              {/* Flequillo limpio */}
              <path
                d="M75 77 C80 56 140 56 145 77 C134 65 112 63 97 67 C88 69 81 73 75 77 Z"
                fill={theme.hairColor}
              />

              <FacialFeatures
                expression={activeEntry.expression}
                primaryColor={safeColor}
                hairColor={theme.hairColor}
              />
            </g>
          </svg>
        )}
      </div>

      <figcaption className="sr-only" aria-live="polite">
        {activeInteraction
          ? `${activeEntry.label} (estado base: ${baseEntry.label})`
          : activeEntry.label}
      </figcaption>
    </figure>
  );
}
