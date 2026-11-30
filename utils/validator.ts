export interface ReasonValidationResult {
  valid: boolean;
  message: string;
  wordCount: number;
  charCount: number;
}

export function validateGenuineEnglishReason(
  rawText: string,
  minChars: number = 150,
  minWords: number = 15,
): ReasonValidationResult {
  const normalized = rawText.replace(/\s+/g, " ").trim();
  const charCount = normalized.length;
  const words = normalized ? normalized.split(" ") : [];
  const wordCount = words.length;

  if (charCount < minChars) {
    return {
      valid: false,
      message: `Write at least ${minChars} characters (${charCount}/${minChars}).`,
      wordCount,
      charCount,
    };
  }

  if (/(.)\1{5,}/i.test(normalized)) {
    return {
      valid: false,
      message: "Avoid repeating the same character many times.",
      wordCount,
      charCount,
    };
  }

  if (wordCount < minWords) {
    return {
      valid: false,
      message: `Write a clear reason with at least ${minWords} words (${wordCount} words).`,
      wordCount,
      charCount,
    };
  }

  const vowelWords = words.filter((word) => /[aeiouy]/i.test(word)).length;
  if (vowelWords / wordCount < 0.7) {
    return {
      valid: false,
      message:
        "Please write a genuine English reason instead of random letters.",
      wordCount,
      charCount,
    };
  }

  return {
    valid: true,
    message: "Reason looks genuine.",
    wordCount,
    charCount,
  };
}
