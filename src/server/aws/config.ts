/**
 * Central AWS configuration for Setu.
 * All credentials remain server-side only (never prefix with NEXT_PUBLIC_).
 */
export interface AwsStatus {
  region: string;
  cognitoConfigured: boolean;
  s3Configured: boolean;
  dynamodbConfigured: boolean;
  snsConfigured: boolean;
  bedrockConfigured: boolean;
  credentialsConfigured: boolean;
}

export function getAwsRegion(): string {
  return process.env.AWS_REGION?.trim() || "ap-south-1";
}

export function getAwsStatus(): AwsStatus {
  const credentialsConfigured = Boolean(
    process.env.AWS_ACCESS_KEY_ID?.trim() && process.env.AWS_SECRET_ACCESS_KEY?.trim()
  );

  return {
    region: getAwsRegion(),
    cognitoConfigured: Boolean(
      process.env.AWS_COGNITO_CLIENT_ID?.trim() && process.env.AWS_COGNITO_USER_POOL_ID?.trim()
    ),
    s3Configured: Boolean(process.env.AWS_S3_BUCKET?.trim() && credentialsConfigured),
    dynamodbConfigured: Boolean(process.env.AWS_DYNAMODB_TABLE?.trim() && credentialsConfigured),
    snsConfigured: Boolean(process.env.AWS_SNS_TOPIC_ARN?.trim() && credentialsConfigured),
    bedrockConfigured: Boolean(process.env.AWS_BEDROCK_MODEL_ID?.trim() && credentialsConfigured),
    credentialsConfigured,
  };
}
