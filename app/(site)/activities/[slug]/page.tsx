import { itemMetadata, ItemPage } from "@/components/details/ItemPage";

export const revalidate = 60;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/activities/[slug]">) {
  return itemMetadata("activity", (await params).slug);
}

export default async function ActivityPage({ params }: PageProps<"/activities/[slug]">) {
  return <ItemPage type="activity" slug={(await params).slug} />;
}
