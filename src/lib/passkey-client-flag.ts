export const PASSKEY_ENROLLED_KEY = "selye_passkey_enrolled";

export function isPasskeyEnrolledLocally(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PASSKEY_ENROLLED_KEY) === "1";
  } catch {
    return false;
  }
}

export function markPasskeyEnrolled(enrolled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enrolled) {
      window.localStorage.setItem(PASSKEY_ENROLLED_KEY, "1");
    } else {
      window.localStorage.removeItem(PASSKEY_ENROLLED_KEY);
    }
  } catch {
    // ignora em modo privado / storage bloqueado
  }
}
