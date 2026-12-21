import type { ContactFallbackCardProps } from './types';

const SAFE_EMAIL_PATTERN =
  /^[^\s@<>(),;:"?#]+@[^\s@<>(),;:"?#]+\.[^\s@<>(),;:"?#]{2,}$/;

function hasControlChars(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

function normalizeText(value?: string | null): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeEmail(value?: string | null): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  // Rechazar saltos de línea, retornos de carro o espacios internos antes de trim
  // para bloquear cualquier inyección de cabeceras en `mailto:`.
  const trimmed = value.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > 254 ||
    hasControlChars(value) ||
    /\s/.test(trimmed) ||
    !SAFE_EMAIL_PATTERN.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

function normalizePhone(value?: string | null): {
  label: string;
  href: string;
} | null {
  const trimmed = normalizeText(value);
  if (!trimmed || hasControlChars(trimmed)) {
    return null;
  }
  const cleaned = trimmed.replace(/[^\d+]/g, '');
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (digitsOnly.length < 3) {
    return null;
  }
  return {
    label: trimmed,
    href: `tel:${cleaned}`,
  };
}

function normalizeExternalUrl(value?: string | null): string | null {
  const trimmed = normalizeText(value);
  if (!trimmed || hasControlChars(trimmed)) {
    return null;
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

export function ContactFallbackCard({
  contactChannels,
  title = 'Canales de contacto directo',
  description = 'No cuento con información aprobada suficiente para responder con certeza. Puedes comunicarte por estos medios:',
  className = '',
}: ContactFallbackCardProps) {
  if (!contactChannels) {
    return null;
  }

  const email = normalizeEmail(contactChannels.email);
  const phone = normalizePhone(contactChannels.phone);
  const whatsappUrl = normalizeExternalUrl(contactChannels.whatsappUrl);
  const supportUrl = normalizeExternalUrl(contactChannels.supportUrl);

  const hasAnyChannel = Boolean(email || phone || whatsappUrl || supportUrl);
  if (!hasAnyChannel) {
    return null;
  }

  return (
    <section
      aria-label={title}
      className={[
        'mt-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-slate-800 shadow-sm',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="mb-2.5 flex items-start gap-2">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4m0 4h.01" strokeLinecap="round" />
          </svg>
        </span>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
            {description}
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {email && (
          <li>
            <a
              href={`mailto:${email}`}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-blue-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
              <span className="truncate">{email}</span>
            </a>
          </li>
        )}

        {phone && (
          <li>
            <a
              href={phone.href}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-blue-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11.2 19a19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="truncate">{phone.label}</span>
            </a>
          </li>
        )}

        {whatsappUrl && (
          <li>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-medium text-emerald-700 transition hover:border-emerald-400 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M21 11.5a8.4 8.4 0 0 1-12.5 7.3L3 20l1.3-5.2A8.5 8.5 0 1 1 21 11.5Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="truncate">WhatsApp</span>
            </a>
          </li>
        )}

        {supportUrl && (
          <li>
            <a
              href={supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-blue-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4m0 3h.01" strokeLinecap="round" />
              </svg>
              <span className="truncate">Centro de soporte</span>
            </a>
          </li>
        )}
      </ul>
    </section>
  );
}
