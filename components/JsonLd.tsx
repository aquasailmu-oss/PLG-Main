export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // "<" is escaped so that content can never close the script element.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
