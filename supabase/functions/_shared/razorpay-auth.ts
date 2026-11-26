const getEnv = (name: string) => Deno.env.get(name)?.trim() || "";

export const getRazorpayCredentials = () => {
  const environment = getEnv("APP_ENV") === "prod" ? "PROD" : "TEST";
  const keyIdName = `RAZORPAY_KEY_ID_${environment}`;
  const keySecretName = `RAZORPAY_KEY_SECRET_${environment}`;
  const environmentKeyId = getEnv(keyIdName);
  const environmentKeySecret = getEnv(keySecretName);

  let keyId = "";
  let keySecret = "";
  if (environmentKeyId || environmentKeySecret) {
    if (!environmentKeyId || !environmentKeySecret) {
      throw new Error(`Both ${keyIdName} and ${keySecretName} must be configured together.`);
    }
    keyId = environmentKeyId;
    keySecret = environmentKeySecret;
  } else {
    keyId = getEnv("RAZORPAY_KEY_ID");
    keySecret = getEnv("RAZORPAY_KEY_SECRET");
    if (!keyId || !keySecret) {
      throw new Error(`Missing Razorpay ${environment.toLowerCase()} credentials. Configure ${keyIdName} and ${keySecretName}.`);
    }
  }

  return {
    environment: environment.toLowerCase(),
    keyId,
    keySecret,
    authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
  };
};
