const BN_TO_EN_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

export function normalizeDigits(input: string): string {
  return input
    .replace(/[০-৯]/g, (ch) => BN_TO_EN_DIGITS[ch] ?? ch)
    .replace(/[\s\-+()]/g, "");
}

export function normalizeBdPhone(input: string): string {
  let digits = normalizeDigits(input);
  if (digits.startsWith("8801") && digits.length === 13) {
    digits = digits.slice(2);
  }
  return digits;
}

export function isValidBdPhone(input: string): boolean {
  const normalized = normalizeBdPhone(input);
  return /^01[3-9]\d{8}$/.test(normalized);
}
