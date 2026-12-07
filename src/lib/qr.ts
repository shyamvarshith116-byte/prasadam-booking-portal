import crypto from "crypto";
import QRCode from "qrcode";

function getQrSecret(): string {
  return process.env.QR_SIGNING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "prasadam-portal-dev-secret";
}

export interface SignedQrPayload {
  v: 1;
  ref: string;
  tok: string;
  sig: string;
}

export function createSignedQrString(bookingReference: string, rawToken: string): string {
  const data = `${bookingReference}:${rawToken}`;
  const sig = crypto.createHmac("sha256", getQrSecret()).update(data).digest("hex").slice(0, 16);
  const payload: SignedQrPayload = {
    v: 1,
    ref: bookingReference,
    tok: rawToken,
    sig,
  };
  return JSON.stringify(payload);
}

export function parseAndVerifyQrString(qrContent: string): {
  valid: boolean;
  bookingReference?: string;
  rawToken?: string;
  error?: string;
} {
  try {
    const trimmed = qrContent.trim();
    // Support raw token fallback or JSON signed payload
    if (!trimmed.startsWith("{")) {
      return { valid: true, rawToken: trimmed };
    }
    const parsed = JSON.parse(trimmed) as Partial<SignedQrPayload>;
    if (!parsed.ref || !parsed.tok || !parsed.sig) {
      return { valid: false, error: "Malformed QR payload" };
    }
    const expectedSig = crypto
      .createHmac("sha256", getQrSecret())
      .update(`${parsed.ref}:${parsed.tok}`)
      .digest("hex")
      .slice(0, 16);

    if (
      parsed.sig.length !== expectedSig.length ||
      !crypto.timingSafeEqual(Buffer.from(parsed.sig), Buffer.from(expectedSig))
    ) {
      return { valid: false, error: "Invalid QR signature" };
    }

    return {
      valid: true,
      bookingReference: parsed.ref,
      rawToken: parsed.tok,
    };
  } catch {
    return { valid: false, error: "Unreadable QR code format" };
  }
}

export async function generateQrDataUrl(content: string): Promise<string> {
  return QRCode.toDataURL(content, {
    width: 320,
    margin: 2,
    color: {
      dark: "#1f1a17",
      light: "#ffffff",
    },
    errorCorrectionLevel: "M",
  });
}
