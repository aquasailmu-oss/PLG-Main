import { redirect } from "next/navigation";
import { itemMetadata, ItemPage } from "@/components/details/ItemPage";
import { getCategories } from "@/lib/data";

export const revalidate = 60;
export const generateStaticParams = () => [];

const comingSoon = async () => (await getCategories()).find((c) => c.slug === "stays")?.status === "coming_soon";

export async function generateMetadata({ params }: PageProps<"/stays/[slug]">) {
  return (await comingSoon()) ? {} : itemMetadata("stay", (await params).slug);
}

export default async function StayPage({ params }: PageProps<"/stays/[slug]">) {
  if (await comingSoon()) redirect("/stays");
  return <ItemPage type="stay" slug={(await params).slug} />;
}
