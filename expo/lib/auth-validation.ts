export const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;

export function isValidEmail(value: string) {
  const email = value.trim().toLowerCase();
  return email.length <= 254 && EMAIL_PATTERN.test(email);
}

export function isValidUsername(value: string) {
  return USERNAME_PATTERN.test(value.trim());
}

export function isStrongPassword(password: string) {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password)
  );
}

export function isPasswordPolicyValid(password: string) {
  return isStrongPassword(password);
}
