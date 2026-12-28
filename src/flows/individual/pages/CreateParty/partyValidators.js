export const PARTY_TAG_RE = /^[a-zA-Z0-9_]+$/;
export const PARTY_NAME_RE = /^[a-zA-Z0-9\s&'\-.]+$/;
export const PARTY_DESC_ALLOWED_RE = /^[a-zA-Z0-9\s.,!?'"\-&():;/+#]+$/;

export function validateName(val) {
  const trimmed = String(val || "").trim();
  if (!trimmed) return "";
  return PARTY_NAME_RE.test(trimmed)
    ? ""
    : "Only letters, numbers, spaces, and & ' - . allowed.";
}

export function validateTag(val) {
  const raw = String(val || "").trim().replace(/^@/, "");
  if (!raw) return "";
  return PARTY_TAG_RE.test(raw)
    ? ""
    : "Use only letters, numbers, and underscores.";
}

export function validateDescription(val) {
  const trimmed = String(val || "").trim();
  if (!trimmed) return "";
  if (!/[a-zA-Z0-9]/.test(trimmed)) {
    return "Description must include letters or numbers, not only symbols.";
  }
  return PARTY_DESC_ALLOWED_RE.test(trimmed)
    ? ""
    : "Unsupported symbols used.";
}
