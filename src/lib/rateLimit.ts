import { NextRequest } from "next/server";

interface BucketEntry {
  timestamps: number[];
}

const ipBuckets = new Map<string, BucketEntry>();

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "127.0.0.1";
}

export function checkIpRateLimit(params: {
  ip: string;
  bucket: string;
  maxRequests: number;
  windowMs: number;
}): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const key = `${params.bucket}:${params.ip}`;
  const entry = ipBuckets.get(key) ?? { timestamps: [] };

  const validTimestamps = entry.timestamps.filter(
    (ts) => now - ts < params.windowMs
  );

  if (validTimestamps.length >= params.maxRequests) {
    const oldest = validTimestamps[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((params.windowMs - (now - oldest)) / 1000)
    );
    ipBuckets.set(key, { timestamps: validTimestamps });
    return { allowed: false, retryAfterSec };
  }

  validTimestamps.push(now);
  ipBuckets.set(key, { timestamps: validTimestamps });

  // Limpieza ocasional de memoria
  if (ipBuckets.size > 2000) {
    for (const [k, v] of ipBuckets.entries()) {
      if (v.timestamps.every((ts) => now - ts >= params.windowMs)) {
        ipBuckets.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}
