import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/layout/PageHero";
import { LEGAL } from "@/lib/legal";

export const generateStaticParams = () => Object.keys(LEGAL).map((page) => ({ page }));
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/legal/[page]">): Promise<Metadata> {
  const { page } = await params;
  const doc = LEGAL[page];
  return doc ? { title: doc.title, alternates: { canonical: `/legal/${page}` }, robots: { index: false } } : {};
}

export default async function Legal({ params }: PageProps<"/legal/[page]">) {
  const doc = LEGAL[(await params).page];
  if (!doc) notFound();
  return (
    <>
      <PageHero kicker="Legal" title={doc.title} />
      <div className="mx-auto grid max-w-[70ch] gap-6 px-4 pb-16">
        <p className="notice">
          <strong>Placeholder text.</strong> This page has not had legal review and must be replaced before launch.
        </p>
        {doc.sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="t-label">{heading}</h2>
            <p className="mt-2">{body}</p>
          </section>
        ))}
      </div>
    </>
  );
}
