import { redirect } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { Logo } from "@/components/brand/Logo";
import { getAdmin } from "@/lib/admin/auth";
import { signIn } from "../session-actions";

export default async function Login() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="mx-auto grid max-w-[420px] gap-6 px-4 py-16 text-center">
      <Logo />
      <h1 className="t-h2">Admin sign in</h1>
      <div className="plate text-left">
        <ActionForm action={signIn}>
          <label className="field">
            <span>Email</span>
            <input className="input" type="email" name="email" required autoComplete="username" />
          </label>
          <label className="field">
            <span>Password</span>
            <input className="input" type="password" name="password" required autoComplete="current-password" />
          </label>
          <button type="submit" className="btn btn-primary">
            Sign in
          </button>
        </ActionForm>
      </div>
    </main>
  );
}
