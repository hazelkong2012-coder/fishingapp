import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

type CaptchaPayload = {
  answer: string;
  expiresAt: number;
};

function getCaptchaSecret() {
  return process.env.AUTH_CAPTCHA_SECRET || process.env.AUTH_PASSWORD || "captcha-secret";
}

function signCaptchaPayload(payload: CaptchaPayload) {
  const raw = `${payload.answer}.${payload.expiresAt}`;
  const signature = createHmac("sha256", getCaptchaSecret()).update(raw).digest("hex");
  return Buffer.from(`${raw}.${signature}`).toString("base64url");
}

function parseCaptchaToken(token: string) {
  const decoded = Buffer.from(token, "base64url").toString("utf8");
  const [answer, expiresAtRaw, signature] = decoded.split(".");
  if (!answer || !expiresAtRaw || !signature) {
    return null;
  }
  const expiresAt = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAt)) {
    return null;
  }
  return { answer, expiresAt, signature };
}

export function createCaptchaChallenge() {
  const left = Math.floor(Math.random() * 9) + 1;
  const right = Math.floor(Math.random() * 9) + 1;
  const answer = String(left + right);
  const expiresAt = Date.now() + 2 * 60 * 1000;
  const token = signCaptchaPayload({ answer, expiresAt });

  return {
    question: `${left} + ${right} = ?`,
    token,
  };
}

export function verifyCaptcha(token: string, userAnswer: string) {
  const parsed = parseCaptchaToken(token);
  if (!parsed) {
    return false;
  }

  if (Date.now() > parsed.expiresAt) {
    return false;
  }

  const expectedToken = signCaptchaPayload({
    answer: parsed.answer,
    expiresAt: parsed.expiresAt,
  });

  const expectedBuffer = Buffer.from(expectedToken);
  const actualBuffer = Buffer.from(token);

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  if (!timingSafeEqual(expectedBuffer, actualBuffer)) {
    return false;
  }

  return parsed.answer === userAnswer.trim();
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${digest}`;
}

export function verifyPassword(password: string, passwordHash: string) {
  const [salt, storedDigest] = passwordHash.split(":");
  if (!salt || !storedDigest) {
    return false;
  }
  const digest = scryptSync(password, salt, 64).toString("hex");
  return timingSafeEqual(Buffer.from(digest), Buffer.from(storedDigest));
}
