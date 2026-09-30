export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_POLICY_ERROR = 'Use at least 8 characters, including an uppercase letter, a lowercase letter and a number.';

/** Shared creation/reset rules. Existing-account sign-in does not use them. */
export function checkPasswordRequirements(password: string) {
  return [
    { id: 'length', label: 'At least 8 characters', met: password.length >= PASSWORD_MIN_LENGTH },
    { id: 'uppercase', label: 'An uppercase letter (A–Z)', met: /[A-Z]/.test(password) },
    { id: 'lowercase', label: 'A lowercase letter (a–z)', met: /[a-z]/.test(password) },
    { id: 'digit', label: 'A number (0–9)', met: /[0-9]/.test(password) },
  ] as const;
}

export function isCreationPasswordValid(password: unknown): password is string {
  return typeof password === 'string'
    && password.length <= PASSWORD_MAX_LENGTH
    && checkPasswordRequirements(password).every(requirement => requirement.met);
}
