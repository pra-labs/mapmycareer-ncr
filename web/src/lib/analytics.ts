/**
 * Umami Telemetry & Frontend Event Instrumentation Helper
 * Safe client-side tracking with PII stripping and null checks.
 */

export type AnalyticsEventPayload = Record<string, string | number | boolean | null | undefined>;

// Global Umami type definition for window
declare global {
  interface Window {
    umami?: {
      track: (eventName: string, eventData?: Record<string, unknown>) => void;
    };
  }
}

export type AnalyticsEventName =
  | 'job_search_filter'
  | 'search_zero_results'
  | 'commute_calculator_used'
  | 'map_pin_select'
  | 'job_detail_open'
  | 'job_apply_outbound'
  | 'ai_assistant_used'
  | 'resume_matcher_applied'
  | 'resume_builder_export'
  | 'talent_alert_submitted'
  | 'ats_audit_completed'
  | 'dev_profile_audited'
  | 'recruiter_email_verified';

// Sensitive query parameters or tokens to strip from URLs / payloads
const SENSITIVE_PARAM_REGEX = /(token|auth|key|secret|password|access_token|refresh_token|id_token|session|bearer)=([^&]+)/gi;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_REGEX = /(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\d{5}[-.\s]?\d{5})/g;

// Known job boards and ATS domains whose job IDs and URL paths should not be redacted as phone numbers
const KNOWN_ATS_DOMAINS = [
  'greenhouse.io',
  'lever.co',
  'naukri.com',
  'workday',
  'datadoghq.com',
  'coinbase.com',
];

/**
 * Checks if a string represents an HTTP/HTTPS URL on a known ATS or job board domain.
 */
function isAtsUrl(val: string): boolean {
  if (!val.startsWith('http://') && !val.startsWith('https://')) {
    return false;
  }
  try {
    const url = new URL(val);
    const hostname = url.hostname.toLowerCase();
    return KNOWN_ATS_DOMAINS.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`) || hostname.includes(domain));
  } catch {
    return false;
  }
}

/**
 * Normalizes search queries to prevent high-cardinality noise in Umami telemetry.
 * Lowercases, collapses whitespace, trims, and truncates to max 60 chars.
 */
export function normalizeSearchQuery(query: unknown): string | undefined {
  if (typeof query !== 'string') return undefined;
  const cleaned = query
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return cleaned || undefined;
}

/**
 * Sanitizes input string to ensure no email, phone, or token credentials leak in telemetry.
 */
function sanitizeValue(val: unknown, key?: string): unknown {
  if (typeof val === 'string') {
    let sanitized = val
      .replace(SENSITIVE_PARAM_REGEX, '$1=[REDACTED]')
      .replace(EMAIL_REGEX, '[EMAIL_REDACTED]');

    // Do not redact numeric IDs as phone numbers if the string is a URL on known ATS/job board domains
    if (!isAtsUrl(val)) {
      sanitized = sanitized.replace(PHONE_REGEX, '[PHONE_REDACTED]');
    }

    // Normalize search queries if key is search_query or query
    if (key === 'search_query' || key === 'query') {
      const normalized = normalizeSearchQuery(sanitized);
      return normalized ?? '';
    }

    return sanitized;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeValue(item, key));
  }
  if (val !== null && typeof val === 'object') {
    const sanitizedObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      // Omit known sensitive keys entirely (passwords, tokens, resumes, full documents)
      if (/password|secret|token|credential|auth|resume_text|document_text|raw_resume/i.test(k)) {
        continue;
      }
      sanitizedObj[k] = sanitizeValue(v, k);
    }
    return sanitizedObj;
  }
  return val;
}

/**
 * Strips PII and sensitive tokens from payload data dictionary.
 */
export function sanitizePayload(payload?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!payload) return undefined;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (/password|secret|token|credential|auth|resume_text|document_text|raw_resume/i.test(key)) {
      continue;
    }
    clean[key] = sanitizeValue(value, key);
  }
  return clean;
}

/**
 * Track custom events in Umami analytics safely.
 */
export function trackEvent(name: AnalyticsEventName, payload?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;

  try {
    const cleanPayload = sanitizePayload(payload);
    const umamiInstance = window.umami;
    if (umamiInstance && typeof umamiInstance.track === 'function') {
      umamiInstance.track(name, cleanPayload);
    }
  } catch (err) {
    // Silently handle any telemetry failures to avoid breaking UX
    if (process.env.NODE_ENV === 'development') {
      console.warn('[Analytics Error]', err);
    }
  }
}
