import type { MaskingReport } from '../types/app';

/**
 * Client-side Privacy Shield: masks sensitive Indian PII before ANY text
 * leaves the browser for AI extraction.
 */
export function maskSensitiveText(raw: string): MaskingReport {
  let maskedText = raw;
  let aadhaarCount = 0;
  let panCount = 0;
  let phoneCount = 0;
  let accountCount = 0;
  let secretPinCount = 0;

  // 1. Secret OTP / PIN / CVV / MPIN values
  maskedText = maskedText.replace(
    /\b(otp|pin|upi\s*pin|mpin|cvv|passcode|password)\s*([:=\-is]+|\s)\s*(\d{3,8})\b/gi,
    (_m, label) => {
      secretPinCount += 1;
      return `${label} [SECRET_PIN_REDACTED]`;
    },
  );

  // 2. PAN numbers (5 letters + 4 digits + 1 letter)
  maskedText = maskedText.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, () => {
    panCount += 1;
    return '[PAN_REDACTED]';
  });

  // 3. Aadhaar numbers (12 digits formatted 4-4-4 or solid 12 digits)
  maskedText = maskedText.replace(/\b(?:\d{4}[\s-]\d{4}[\s-]\d{4}|\d{12})\b/g, () => {
    aadhaarCount += 1;
    return '[AADHAAR_REDACTED]';
  });

  // 4. Bank account numbers (explicitly labeled or 11-18 digit numbers)
  maskedText = maskedText.replace(
    /\b(a\/c|acct|account|acc\s*no\.?)\s*[:=\-#]?\s*(\d{9,18})\b/gi,
    (_m, label) => {
      accountCount += 1;
      return `${label} [ACCOUNT_REDACTED]`;
    },
  );
  maskedText = maskedText.replace(/\b\d{11,18}\b/g, () => {
    accountCount += 1;
    return '[ACCOUNT_REDACTED]';
  });

  // 5. Indian mobile phone numbers (+91 optional, 10 digits starting with 6-9)
  maskedText = maskedText.replace(
    /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g,
    () => {
      phoneCount += 1;
      return '[PHONE_REDACTED]';
    },
  );

  const tags: string[] = [];
  if (aadhaarCount > 0) tags.push(`${aadhaarCount} Aadhaar`);
  if (panCount > 0) tags.push(`${panCount} PAN`);
  if (phoneCount > 0) tags.push(`${phoneCount} Phone`);
  if (accountCount > 0) tags.push(`${accountCount} Bank A/c`);
  if (secretPinCount > 0) tags.push(`${secretPinCount} OTP/PIN`);

  const totalMasked = aadhaarCount + panCount + phoneCount + accountCount + secretPinCount;

  return {
    maskedText,
    aadhaarCount,
    panCount,
    phoneCount,
    accountCount,
    secretPinCount,
    totalMasked,
    tags,
  };
}

/**
 * Downscales an uploaded image on-device to JPEG and strips EXIF metadata
 * via canvas re-encoding. Optionally masks the top header strip where ID
 * numbers are commonly printed on KYC/passbook slips.
 */
export async function sanitizeImageClientSide(
  file: File,
  options: { maskTopStrip?: boolean } = {},
): Promise<{ base64: string; mimeType: string; dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        const maxDim = 1280;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas processing is unavailable on this browser.'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Optional privacy mask over top header strip containing personal ID info
        if (options.maskTopStrip) {
          const maskHeight = Math.round(height * 0.14);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, width, maskHeight);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = `600 ${Math.max(12, Math.round(maskHeight * 0.28))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('PRIVACY SHIELD: HEADER ID AREA MASKED ON DEVICE', width / 2, maskHeight / 2 + 5);
        }

        const mimeType = 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, 0.84);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ base64, mimeType, dataUrl, width, height });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
