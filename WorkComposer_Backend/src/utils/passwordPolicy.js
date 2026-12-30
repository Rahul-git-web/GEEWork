export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const UPPERCASE_RE = /[A-Z]/;
const LOWERCASE_RE = /[a-z]/;
const DIGIT_RE = /[0-9]/;
const SPECIAL_RE = /[^A-Za-z0-9\s]/;

/**
 * Validates a password against the GEEWork mixed-password policy.
 * Never trims the raw password for hashing checks; rejects whitespace-only values.
 *
 * @param {unknown} password
 * @returns {{ valid: boolean, message: string, missing: string[] }}
 */
export function validatePasswordStrength(password) {
  if (typeof password !== "string") {
    return {
      valid: false,
      message: "Password must be a non-empty string.",
      missing: ["a valid password"],
    };
  }

  if (password.trim().length === 0) {
    return {
      valid: false,
      message: "Password cannot be empty.",
      missing: ["a non-empty password"],
    };
  }

  const missing = [];

  if (password.length < PASSWORD_MIN_LENGTH) {
    missing.push(`at least ${PASSWORD_MIN_LENGTH} characters`);
  }

  if (password.length > PASSWORD_MAX_LENGTH) {
    missing.push(`no more than ${PASSWORD_MAX_LENGTH} characters`);
  }

  if (!UPPERCASE_RE.test(password)) {
    missing.push("an uppercase letter (A-Z)");
  }

  if (!LOWERCASE_RE.test(password)) {
    missing.push("a lowercase letter (a-z)");
  }

  if (!DIGIT_RE.test(password)) {
    missing.push("a number (0-9)");
  }

  if (!SPECIAL_RE.test(password)) {
    missing.push("a special character");
  }

  if (missing.length > 0) {
    return {
      valid: false,
      message: `Password must contain ${missing.join(", ")}.`,
      missing,
    };
  }

  return {
    valid: true,
    message: "",
    missing: [],
  };
}

export default {
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  validatePasswordStrength,
};
