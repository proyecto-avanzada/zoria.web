import React, { useEffect, useId, useRef, useState } from 'react';
import { ContactFallbackCard } from './ContactFallbackCard';
import { mockSendChatMessage } from './mockChat';
import type {
  ChatBoxProps,
  ChatMessage,
  ChatQueryRequest,
  ChatQueryResponse,
} from './types';

export const MAX_CHAT_MESSAGE_LENGTH = 1000;
const RESPONSE_DISPLAY_DURATION_MS = 1200;

function generateId(prefix: string): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createInitialMessages(welcomeMessage?: string): ChatMessage[] {
  if (!welcomeMessage || welcomeMessage.trim().length === 0) {
    return [];
  }
  return [
    {
      id: 'welcome-message',
      role: 'assistant',
      text: welcomeMessage,
      timestamp: new Date().toISOString(),
    },
  ];
}

interface FailedRequestState {
  messageId: string;
  text: string;
  request: ChatQueryRequest;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ChatBox({
  onSendMessage,
  onAvatarStateChange,
  onAvatarInteraction,
  channel = 'web',
  slug,
  widgetKey,
  sessionId,
  title = 'Chat con ZORIA',
  welcomeMessage = '¡Hola! Soy tu representante virtual. ¿En qué puedo ayudarte hoy?',
  placeholder = 'Escribe tu pregunta aquí...',
  initialMessages,
  className = '',
}: ChatBoxProps) {
  const inputId = useId();
  const errorId = useId();
  const counterId = useId();

  const [messages, setMessages] = useState<ChatMessage[]>(
    () => initialMessages ?? createInitialMessages(welcomeMessage),
  );
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [failedRequest, setFailedRequest] = useState<FailedRequestState | null>(
    null,
  );

  const isSendingRef = useRef(false);
  const sessionIdRef = useRef<string>(sessionId ?? generateId('session'));
  const returnToIdleTimerRef = useRef<number | null>(null);
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (returnToIdleTimerRef.current !== null) {
        window.clearTimeout(returnToIdleTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (sessionId) {
      sessionIdRef.current = sessionId;
    }
  }, [sessionId]);

  useEffect(() => {
    const target = endOfMessagesRef.current;
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'end',
      });
    }
  }, [messages, isSending, requestError]);

  const trimmedLength = inputValue.trim().length;
  const isOverLimit = trimmedLength > MAX_CHAT_MESSAGE_LENGTH;

  const scheduleReturnToIdle = () => {
    if (returnToIdleTimerRef.current !== null) {
      window.clearTimeout(returnToIdleTimerRef.current);
    }
    returnToIdleTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current && !isSendingRef.current) {
        onAvatarStateChange?.('espera_viva');
      }
    }, RESPONSE_DISPLAY_DURATION_MS);
  };

  const dispatchMessage = async (
    payload: FailedRequestState,
    isRetry: boolean,
  ) => {
    // Guarda síncrona para impedir cualquier envío paralelo (RN-06).
    if (isSendingRef.current) {
      return;
    }

    setValidationError(null);
    setRequestError(null);
    setFailedRequest(null);

    if (returnToIdleTimerRef.current !== null) {
      window.clearTimeout(returnToIdleTimerRef.current);
      returnToIdleTimerRef.current = null;
    }

    isSendingRef.current = true;
    setIsSending(true);

    if (isRetry) {
      setMessages((previous) =>
        previous.map((item) =>
          item.id === payload.messageId ? { ...item, failed: false } : item,
        ),
      );
    } else {
      const userMessage: ChatMessage = {
        id: payload.messageId,
        role: 'user',
        text: payload.text,
        timestamp: new Date().toISOString(),
        failed: false,
      };
      setInputValue('');
      setMessages((previous) => [...previous, userMessage]);
    }

    onAvatarStateChange?.('procesando');

    try {
      const response: ChatQueryResponse = onSendMessage
        ? await onSendMessage(payload.text, payload.request)
        : await mockSendChatMessage(payload.text);

      if (!isMountedRef.current) {
        return;
      }

      const assistantMessage: ChatMessage = {
        id: generateId('bot'),
        role: 'assistant',
        text: response.answer,
        timestamp: new Date().toISOString(),
        abstained: response.abstained,
        interactionCode: response.interactionCode ?? null,
        contactChannels: response.contactChannels,
        latencyMs: response.latencyMs,
      };

      setMessages((previous) => [...previous, assistantMessage]);
      onAvatarStateChange?.('respondiendo');

      if (response.abstained) {
        onAvatarInteraction?.('invitacion_contacto');
      } else if (response.interactionCode) {
        onAvatarInteraction?.(response.interactionCode);
      }

      scheduleReturnToIdle();
    } catch {
      if (!isMountedRef.current) {
        return;
      }
      setMessages((previous) =>
        previous.map((item) =>
          item.id === payload.messageId ? { ...item, failed: true } : item,
        ),
      );
      setFailedRequest(payload);
      setRequestError(
        'No fue posible obtener respuesta en este momento. Puedes reintentar el envío de tu mensaje.',
      );
      onAvatarInteraction?.('apoyo_empatico');
      onAvatarStateChange?.('espera_viva');
    } finally {
      isSendingRef.current = false;
      if (isMountedRef.current) {
        setIsSending(false);
      }
    }
  };

  const executeSend = async () => {
    if (isSendingRef.current) {
      return;
    }

    const trimmed = inputValue.trim();

    if (trimmed.length === 0) {
      setValidationError('Escribe un mensaje antes de enviarlo.');
      return;
    }

    if (trimmed.length > MAX_CHAT_MESSAGE_LENGTH) {
      setValidationError(
        `El mensaje no puede superar los ${MAX_CHAT_MESSAGE_LENGTH} caracteres.`,
      );
      return;
    }

    const clientMessageId = generateId('msg');
    const requestPayload: ChatQueryRequest = {
      channel,
      slug,
      widgetKey,
      sessionId: sessionIdRef.current,
      clientMessageId,
      message: trimmed,
      enableVoiceResponse: false,
    };

    await dispatchMessage(
      {
        messageId: clientMessageId,
        text: trimmed,
        request: requestPayload,
      },
      false,
    );
  };

  const handleRetry = () => {
    if (!failedRequest || isSendingRef.current) {
      return;
    }
    void dispatchMessage(failedRequest, true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void executeSend();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) {
      return;
    }
    if (event.nativeEvent.isComposing) {
      return;
    }
    event.preventDefault();
    void executeSend();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = event.target.value;
    setInputValue(nextValue);

    const nextTrimmedLength = nextValue.trim().length;
    if (nextTrimmedLength > MAX_CHAT_MESSAGE_LENGTH) {
      setValidationError(
        `El mensaje no puede superar los ${MAX_CHAT_MESSAGE_LENGTH} caracteres.`,
      );
    } else if (validationError) {
      setValidationError(null);
    }
  };

  return (
    <section
      aria-label={title}
      className={[
        'flex h-full min-h-[420px] w-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">
            {isSending ? 'Procesando tu consulta...' : 'Una consulta por vez'}
          </p>
        </div>
        <span
          className={[
            'h-2.5 w-2.5 rounded-full',
            isSending ? 'animate-pulse bg-amber-400' : 'bg-emerald-500',
          ].join(' ')}
          aria-hidden="true"
        />
      </header>

      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
      >
        {messages.map((message) => {
          const isUser = message.role === 'user';
          return (
            <article
              key={message.id}
              className={[
                'flex flex-col',
                isUser ? 'items-end' : 'items-start',
              ].join(' ')}
            >
              <div
                className={[
                  'max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words sm:max-w-[80%]',
                  isUser
                    ? message.failed
                      ? 'rounded-br-md border border-rose-300 bg-rose-600 text-white'
                      : 'rounded-br-md bg-blue-600 text-white'
                    : 'rounded-bl-md bg-slate-100 text-slate-800',
                ].join(' ')}
              >
                <p className="whitespace-pre-wrap">{message.text}</p>
              </div>

              {isUser && message.failed && (
                <span className="mt-1 text-[11px] font-medium text-rose-600">
                  No enviado
                </span>
              )}

              {!isUser && message.abstained && (
                <div className="w-full max-w-[92%] sm:max-w-[85%]">
                  <ContactFallbackCard
                    contactChannels={message.contactChannels}
                  />
                </div>
              )}
            </article>
          );
        })}

        {isSending && (
          <div
            aria-live="polite"
            className="flex items-center gap-2 text-xs text-slate-500"
          >
            <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-blue-500" />
            <span>ZORIA está respondiendo...</span>
          </div>
        )}

        <div ref={endOfMessagesRef} />
      </div>

      {requestError && (
        <div
          role="alert"
          className="mx-4 mb-2 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          <span>{requestError}</span>
          {failedRequest && (
            <button
              type="button"
              onClick={handleRetry}
              disabled={isSending}
              className="shrink-0 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="border-t border-slate-200 bg-slate-50/60 p-3 sm:p-4"
      >
        <label htmlFor={inputId} className="sr-only">
          Escribe tu mensaje para ZORIA
        </label>

        <div className="flex items-end gap-2">
          <textarea
            id={inputId}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            rows={2}
            placeholder={placeholder}
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? `${errorId} ${counterId}` : counterId}
            className="min-h-[48px] flex-1 resize-none rounded-2xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
          />

          <button
            type="submit"
            disabled={isSending}
            aria-label="Enviar mensaje"
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
          >
            {isSending ? 'Enviando...' : 'Enviar'}
          </button>
        </div>

        <div className="mt-2 flex items-start justify-between gap-3">
          {validationError ? (
            <p id={errorId} role="alert" className="text-xs font-medium text-rose-600">
              {validationError}
            </p>
          ) : (
            <p className="text-xs text-slate-400">
              Enter para enviar · Shift + Enter para salto de línea
            </p>
          )}

          <span
            id={counterId}
            aria-live="polite"
            className={[
              'shrink-0 text-xs font-medium tabular-nums',
              isOverLimit ? 'text-rose-600' : 'text-slate-500',
            ].join(' ')}
          >
            {trimmedLength}/{MAX_CHAT_MESSAGE_LENGTH}
          </span>
        </div>
      </form>
    </section>
  );
}
