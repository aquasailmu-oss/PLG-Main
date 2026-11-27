"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createImageUpload, registerImage } from "@/app/admin/(panel)/items/actions";

export function ImageUpload({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [state, setState] = useState<{ ok?: boolean; message?: string }>({});
  const [busy, setBusy] = useState(false);

  async function upload(form: HTMLFormElement) {
    const data = new FormData(form);
    const file = data.get("file");
    const alt = String(data.get("alt") ?? "").trim();
    if (!(file instanceof File) || !file.size) return setState({ message: "Choose a picture." });
    if (!alt) return setState({ message: "Describe the picture (alt text)." });
    setBusy(true);
    setState({});
    try {
      const slot = await createImageUpload(itemId, file.type, file.size);
      if (!slot.ok) return setState({ message: slot.message });
      const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const sent = await supabase.storage.from("item-images").uploadToSignedUrl(slot.path, slot.token, file, {
        contentType: file.type,
        cacheControl: "31536000",
      });
      if (sent.error) return setState({ message: sent.error.message });
      const saved = await registerImage(itemId, slot.path, alt);
      setState(saved);
      if (saved.ok) {
        form.reset();
        router.refresh();
      }
    } catch {
      setState({ message: "The upload failed. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void upload(e.currentTarget);
      }}
    >
      <label className="field">
        <span>Picture (JPEG, PNG, WebP or AVIF, up to 5 MB)</span>
        <input className="input" type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif" required />
      </label>
      <label className="field">
        <span>Description for screen readers (alt text)</span>
        <input className="input" name="alt" maxLength={300} required />
      </label>
      {state.message && (
        <p className={`notice ${state.ok ? "notice-ok" : "notice-error"}`} role={state.ok ? "status" : "alert"}>
          {state.message}
        </p>
      )}
      <button type="submit" className="btn" disabled={busy}>
        {busy ? "Uploading…" : "Upload picture"}
      </button>
    </form>
  );
}
