import { createCipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function secret() {
  const value = process.env.SLACK_TOKEN_ENCRYPTION_KEY;
  if (!value || !/^[0-9a-fA-F]{64}$/.test(value)) throw new Error("SLACK_TOKEN_ENCRYPTION_KEY 설정이 필요해요.");
  return Buffer.from(value, "hex");
}

export function encryptSlackToken(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function signSlackState(userId: string, issuedAt = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ userId, issuedAt, nonce: randomBytes(12).toString("hex") })).toString("base64url");
  const signature = createHmac("sha256", process.env.SLACK_CLIENT_SECRET ?? "").update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySlackState(state: string) {
  const [payload, signature] = state.split(".");
  if (!payload || !signature || !process.env.SLACK_CLIENT_SECRET) return null;
  const expected = createHmac("sha256", process.env.SLACK_CLIENT_SECRET).update(payload).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { userId: string; issuedAt: number };
    if (!data.userId || !data.issuedAt || Date.now() - data.issuedAt > 10 * 60 * 1000) return null;
    return data;
  } catch { return null; }
}
