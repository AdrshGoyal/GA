export function isValidMobileNumber(value: string): boolean {
  const trimmedValue = value.trim();
  const digitCount = trimmedValue.replace(/\D/g, '').length;
  return /^\+?[\d\s()-]+$/.test(trimmedValue) && digitCount >= 10 && digitCount <= 15;
}

export function normalizeIndianPhoneNumber(value: string): string {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits.length === 10 ? `91${digits}` : digits;
}
