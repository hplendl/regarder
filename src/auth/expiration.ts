export const DEFAULT_IWA_EXPIRATION_MINUTES = 60;

/** Minutes sent to generateToken for Integrated Windows Authentication. */
export function iwaExpirationMinutes(expiration: number | undefined): number {
  if (typeof expiration === "number" && Number.isFinite(expiration) && expiration > 0) {
    return Math.floor(expiration);
  }
  return DEFAULT_IWA_EXPIRATION_MINUTES;
}
