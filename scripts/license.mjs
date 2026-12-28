// The package author chooses the terms. Official release policy is checked separately.
export function validLicense(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 500 &&
    value.trim() === value && !/[\p{Cc}\p{Cs}\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/u.test(value) &&
    /[^\s\u200b-\u200d\u2060]/u.test(value);
}

export function validLicenseFile(bytes) {
  if (!bytes?.length) return false;
  try {
    const text = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    return !text.includes('\0') && /[^\s\u0085\u200b-\u200d\u2060]/u.test(text);
  } catch {
    return false;
  }
}
