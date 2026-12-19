import crypto from "node:crypto";
import { getAwsRegion } from "./config";

function hmacSha256(key: string | Buffer, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data).digest();
}

function sha256Hex(data: string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function buildSigV4Headers(params: {
  service: string;
  host: string;
  method: string;
  canonicalUri: string;
  body: string;
  contentType: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  sessionToken?: string;
}): Record<string, string> {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(params.body);

  const canonicalHeaders =
    `content-type:${params.contentType}\n` +
    `host:${params.host}\n` +
    `x-amz-date:${amzDate}\n` +
    (params.sessionToken ? `x-amz-security-token:${params.sessionToken}\n` : "");

  const signedHeaders = params.sessionToken
    ? "content-type;host;x-amz-date;x-amz-security-token"
    : "content-type;host;x-amz-date";

  const canonicalRequest = [
    params.method,
    params.canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${params.region}/${params.service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, params.region);
  const kService = hmacSha256(kRegion, params.service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  const headers: Record<string, string> = {
    "Content-Type": params.contentType,
    "X-Amz-Date": amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (params.sessionToken) {
    headers["X-Amz-Security-Token"] = params.sessionToken;
  }
  return headers;
}

/**
 * Publishes an alert message to AWS SNS when AWS_SNS_TOPIC_ARN and credentials are configured.
 * Uses pure Node crypto SigV4 signing so no extra SDK bundle is required.
 */
export async function publishSnsAlert(subject: string, message: string): Promise<boolean> {
  const topicArn = process.env.AWS_SNS_TOPIC_ARN?.trim();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const sessionToken = process.env.AWS_SESSION_TOKEN?.trim();

  if (!topicArn || !accessKeyId || !secretAccessKey) {
    return false;
  }

  const region = getAwsRegion();
  const host = `sns.${region}.amazonaws.com`;
  const body = new URLSearchParams({
    Action: "Publish",
    Version: "2010-03-31",
    TopicArn: topicArn,
    Subject: subject.slice(0, 100),
    Message: message,
  }).toString();

  try {
    const headers = buildSigV4Headers({
      service: "sns",
      host,
      method: "POST",
      canonicalUri: "/",
      body,
      contentType: "application/x-www-form-urlencoded; charset=utf-8",
      accessKeyId,
      secretAccessKey,
      region,
      sessionToken,
    });

    const res = await fetch(`https://${host}/`, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch (err) {
    console.warn("AWS SNS publish failed:", err);
    return false;
  }
}

export { buildSigV4Headers };
