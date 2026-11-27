import { rm } from "node:fs/promises";
import { service } from "../support/local";
import { ADMIN } from "./helpers";

export default async function setup() {
  const db = service();
  await rm("test-results-outbox", { recursive: true, force: true });
  const users = await db.auth.admin.listUsers({ perPage: 1000 });
  const existing = users.data.users.find((u) => u.email === ADMIN.email);
  const result = existing
    ? await db.auth.admin.updateUserById(existing.id, { password: ADMIN.password })
    : await db.auth.admin.createUser({ ...ADMIN, email_confirm: true });
  if (result.error) throw result.error;
}
