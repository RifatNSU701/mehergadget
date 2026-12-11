export type EmailValidationResult =
  | { valid: true; normalized: string }
  | { valid: false; error: string };

const DISPOSABLE_EMAIL_DOMAINS = [
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
  "sharklasers.com",
  "trashmail.com",
  "getnada.com",
  "dispostable.com",
  "fakeinbox.com",
  "throwawaymail.com",
] as const;

const STRICT_EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function validateRealEmail(
  rawEmail: string,
  lang: "en" | "bn" = "en"
): EmailValidationResult {
  const normalized = rawEmail.trim().toLowerCase();

  const invalidSyntaxMsg =
    lang === "bn"
      ? "অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন (যেমন: name@gmail.com)।"
      : "Please enter a valid email address (e.g., name@gmail.com).";

  const disposableMsg =
    lang === "bn"
      ? "অস্থায়ী বা ডিসপোজেবল ইমেইল গ্রহণযোগ্য নয়। অনুগ্রহ করে আপনার বৈধ ব্যক্তিগত বা প্রাতিষ্ঠানিক ইমেইল (যেমন: Gmail, Outlook, Yahoo) ব্যবহার করুন।"
      : "Disposable or temporary email addresses are not allowed. Please use a valid personal or company email (e.g., Gmail, Outlook, Yahoo).";

  if (!normalized || normalized.length > 254 || /\s/.test(normalized)) {
    return { valid: false, error: invalidSyntaxMsg };
  }

  if (normalized.includes("..") || !STRICT_EMAIL_REGEX.test(normalized)) {
    return { valid: false, error: invalidSyntaxMsg };
  }

  const parts = normalized.split("@");
  if (parts.length !== 2) {
    return { valid: false, error: invalidSyntaxMsg };
  }

  const [localPart, domainPart] = parts;
  if (
    !localPart ||
    localPart.length > 64 ||
    localPart.startsWith(".") ||
    localPart.endsWith(".")
  ) {
    return { valid: false, error: invalidSyntaxMsg };
  }

  const domainLabels = domainPart.split(".");
  const tld = domainLabels[domainLabels.length - 1] ?? "";
  if (domainLabels.length < 2 || !/^[a-z]{2,24}$/i.test(tld)) {
    return { valid: false, error: invalidSyntaxMsg };
  }

  const isDisposable = DISPOSABLE_EMAIL_DOMAINS.some(
    (blocked) => domainPart === blocked || domainPart.endsWith(`.${blocked}`)
  );

  if (isDisposable) {
    return { valid: false, error: disposableMsg };
  }

  return { valid: true, normalized };
}
