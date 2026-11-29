export interface RedactionPass {
  text: string;
  redactedCount: number;
  kinds: string[];
}

const PHONE =
  /\b(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]?\d{3}[-.\s]?\d{4}\b/g;

const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

const STREET =
  /\b\d{1,6}\s+(?:[A-Za-z0-9.'-]+\s+){1,5}(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd|Court|Ct|Way|Place|Pl|Terrace|Ter)\b\.?/gi;

const LABELED_NAME =
  /\b(?:[Ss]eller|[Bb]uyer|[Oo]wner|[Cc]ontact|[Nn]ame|[Ll]andlord|[Tt]enant)\s*:\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/g;

const ROLE_NAME =
  /\b(?:Seller|Buyer|Owner|Contact|Landlord|Tenant)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/g;

const HONORIFIC =
  /\b(?:Mr|Mrs|Ms|Miss|Dr)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/g;

function replaceAll(
  input: string,
  pattern: RegExp,
  token: string,
  kind: string,
  kinds: string[],
): { text: string; count: number } {
  pattern.lastIndex = 0;
  let count = 0;
  const text = input.replace(pattern, () => {
    count += 1;
    return token;
  });
  if (count > 0) {
    kinds.push(kind);
  }
  return { text, count };
}

export function redactText(input: string): RedactionPass {
  const kinds: string[] = [];
  let text = input;
  let redactedCount = 0;

  const steps: Array<[RegExp, string, string]> = [
    [PHONE, "[phone removed]", "phone"],
    [EMAIL, "[email removed]", "email"],
    [STREET, "[address removed]", "address"],
    [LABELED_NAME, "[name removed]", "name"],
    [ROLE_NAME, "[name removed]", "name"],
    [HONORIFIC, "[name removed]", "name"],
  ];

  for (const [pattern, token, kind] of steps) {
    const result = replaceAll(text, pattern, token, kind, kinds);
    text = result.text;
    redactedCount += result.count;
  }

  return { text, redactedCount, kinds };
}

export function containsSensitiveFragment(original: string, candidate: string): boolean {
  PHONE.lastIndex = 0;
  const phones = original.match(PHONE) ?? [];
  for (const phone of phones) {
    const digits = phone.replace(/\D/g, "");
    const candidateDigits = candidate.replace(/\D/g, "");
    if (digits.length >= 10 && candidateDigits.includes(digits)) {
      return true;
    }
  }

  EMAIL.lastIndex = 0;
  const emails = original.match(EMAIL) ?? [];
  const lower = candidate.toLowerCase();
  return emails.some((email) => lower.includes(email.toLowerCase()));
}

export function redactAddressField(address: string | undefined): { text: string; count: number } {
  const trimmed = address?.trim() ?? "";
  if (!trimmed) {
    return { text: "", count: 0 };
  }
  return { text: "[address removed]", count: 1 };
}
