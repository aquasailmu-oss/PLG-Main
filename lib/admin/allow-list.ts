/** Only these addresses may use /admin, whatever else exists in Supabase Auth. */
export function isAllowedAdmin(email: string | undefined | null, list = process.env.ADMIN_EMAILS): boolean {
  if (!email) return false;
  return (list ?? "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}
