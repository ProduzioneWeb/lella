import "server-only";

export function waitlistReady() {
  return (
    process.env.WAITLIST_ENABLED === "true" &&
    process.env.PRIVACY_APPROVED === "true" &&
    Boolean(
      process.env.SITE_ORIGIN &&
      process.env.SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.WAITLIST_IP_HEADER &&
      process.env.WAITLIST_HASH_SECRET &&
      process.env.PRIVACY_VERSION,
    )
  );
}
