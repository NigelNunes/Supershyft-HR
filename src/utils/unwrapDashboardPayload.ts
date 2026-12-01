/**
 * Dashboard GET/PUT payloads are wrapped as { data, name, description, meta }.
 * The API client peels one `data`; PUT /refresh often leaves another envelope.
 * Keep unwrapping while the object is only that envelope — stop on real section data
 * (KPIs, ranking city map, chart series, etc.).
 *
 * Production responses may also include `intelligence` (and similar metadata) on the
 * envelope. Those must not block unwrapping, or mappers see the wrapper and charts
 * incorrectly fall back to Coming soon.
 */
const ENVELOPE_KEYS = new Set([
  'data',
  'name',
  'description',
  'meta',
  'section',
  'report_id',
  'report_bts',
  'intelligence',
]);

/** Top-level keys that mean this object is already section content, not a wrapper. */
const SECTION_PAYLOAD_MARKERS = new Set([
  'age_group',
  'group',
  'count',
  'percent',
  'enrolled',
  'total_enrolled',
  'total_employees',
  'employees_enrolled',
  'male_enrolled',
  'female_enrolled',
  'male',
  'female',
  'diseases',
  'nutrition',
  'fitness',
  'lifestyle',
  'vitamin_profile',
  'diabetes_profile',
  'lipid_profile',
  'inflammatory',
  'low_risk',
  'healthy_habits',
  'healthy_profiles',
  'avg_metabolic_score',
  'total_blood_test',
  'doctor_consultation',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function looksLikeSectionPayload(value: Record<string, unknown>): boolean {
  return Object.keys(value).some((key) => SECTION_PAYLOAD_MARKERS.has(key));
}

function isSectionEnvelope(value: unknown): value is Record<string, unknown> & { data: unknown } {
  if (!isPlainObject(value) || !('data' in value) || value.data === undefined) return false;
  // Already unwrapped section content that happens to include a nested `data` field.
  if (looksLikeSectionPayload(value)) return false;
  const keys = Object.keys(value);
  // Classic envelope: only known wrapper keys.
  if (keys.every((key) => ENVELOPE_KEYS.has(key))) return true;
  // Envelope with extra metadata (future API fields) still wraps section `data`.
  return (
    'name' in value ||
    'description' in value ||
    'meta' in value ||
    'intelligence' in value ||
    'section' in value
  );
}

export function unwrapDashboardPayload<T>(payload: unknown): T {
  let current = payload;
  for (let i = 0; i < 5; i += 1) {
    if (!isPlainObject(current)) break;
    if ('section' in current && current.section !== undefined) {
      current = current.section;
      continue;
    }
    if (isSectionEnvelope(current)) {
      current = current.data;
      continue;
    }
    break;
  }
  return current as T;
}
