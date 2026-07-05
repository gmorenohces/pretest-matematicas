import crypto from "node:crypto";

const SESSION_SECRET =
  process.env.SESSION_SECRET || "dev-secret-change-me";

function base64UrlEncode(value: string) {
  return Buffer.from(value)
    .toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url")
    .toString("utf8");
}

function sign(value: string) {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(value)
    .digest("base64url");
}

export function createSessionToken(payload: Record<string, unknown>) {
  const body = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 4,
  };

  const encodedPayload = base64UrlEncode(JSON.stringify(body));
  const signature = sign(encodedPayload);

  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken<T>(token?: string): T | null {
  if (!token) return null;

  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature) return null;

  const expectedSignature = sign(encodedPayload);

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  const payload = JSON.parse(base64UrlDecode(encodedPayload));

  if (!payload.exp || Date.now() > payload.exp) {
    return null;
  }

  return payload as T;
}