import type { Email } from "./send";

const escape = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type EmailContent = {
  subject: string;
  heading: string;
  paragraphs: string[];
  rows?: [string, string][];
  action?: { label: string; url: string };
};

/** One layout for every message. Mail clients need inline colours, so the tokens are repeated here. */
export function render(to: string, c: EmailContent, idempotencyKey?: string): Email {
  const text = [
    c.heading,
    "",
    ...c.paragraphs,
    "",
    ...(c.rows ?? []).map(([k, v]) => `${k}: ${v}`),
    ...(c.action ? ["", `${c.action.label}: ${c.action.url}`] : []),
    "",
    "PrimaLuxGo, private Mauritius",
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#F7F1E6;color:#0A1F2B;font-family:Georgia,serif;font-size:16px;line-height:1.5">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="text-align:center;font-size:24px;color:#0E5A6E;margin:0 0 4px">PrimaLuxGo</p>
<p style="text-align:center;font-size:11px;letter-spacing:4px;color:#7A5C22;margin:0 0 20px">PRIVATE MAURITIUS</p>
<div style="background:#FFFDF8;border:1px solid #D9CDB5;border-top:3px double #C8A25B;padding:24px">
<h1 style="font-size:20px;font-weight:normal;margin:0 0 16px">${escape(c.heading)}</h1>
${c.paragraphs.map((p) => `<p>${escape(p)}</p>`).join("")}
${
  c.rows?.length
    ? `<table style="width:100%;border-collapse:collapse">${c.rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:6px 8px 6px 0;color:#3E5A66;vertical-align:top;border-top:1px solid #D9CDB5">${escape(k)}</td><td style="padding:6px 0;border-top:1px solid #D9CDB5;white-space:pre-line">${escape(v)}</td></tr>`,
        )
        .join("")}</table>`
    : ""
}
${
  c.action
    ? `<p style="margin:24px 0 0"><a href="${escape(c.action.url)}" style="display:inline-block;background:#0E5A6E;color:#F7F1E6;padding:12px 24px;text-decoration:none">${escape(c.action.label)}</a></p>`
    : ""
}
</div></div></body></html>`;

  return { to, subject: c.subject, text, html, idempotencyKey };
}
