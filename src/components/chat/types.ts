import type {
  AvatarBaseState,
  AvatarInteractionCode,
} from '../avatar/types';

export interface ContactChannels {
  email?: string | null;
  phone?: string | null;
  whatsappUrl?: string | null;
  supportUrl?: string | null;
}

export interface ChatQueryRequest {
  channel?: 'web' | 'widget';
  slug?: string;
  widgetKey?: string;
  sessionId: string;
  clientMessageId: string;
  message: string;
  enableVoiceResponse?: boolean;
}

export interface ChatQueryResponse {
  answer: string;
  abstained: boolean;
  interactionCode?: AvatarInteractionCode | null;
  audioBase64?: string | null;
  contactChannels: ContactChannels | null;
  latencyMs: number;
}

export type ChatMessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatMessageRole;
  text: string;
  timestamp: string;
  abstained?: boolean;
  interactionCode?: AvatarInteractionCode | null;
  contactChannels?: ContactChannels | null;
  latencyMs?: number;
  failed?: boolean;
}

export interface ContactFallbackCardProps {
  contactChannels: ContactChannels | null | undefined;
  title?: string;
  description?: string;
  className?: string;
}

export interface ChatBoxProps {
  onSendMessage?: (
    message: string,
    request: ChatQueryRequest,
  ) => Promise<ChatQueryResponse>;
  onAvatarStateChange?: (state: AvatarBaseState) => void;
  onAvatarInteraction?: (code: AvatarInteractionCode) => void;
  channel?: 'web' | 'widget';
  slug?: string;
  widgetKey?: string;
  sessionId?: string;
  title?: string;
  welcomeMessage?: string;
  placeholder?: string;
  initialMessages?: ChatMessage[];
  className?: string;
}
