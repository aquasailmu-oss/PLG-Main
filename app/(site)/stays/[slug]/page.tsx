import { itemMetadata, ItemPage } from "@/components/details/ItemPage";

export const revalidate = 60;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/stays/[slug]">) {
  return itemMetadata("stay", (await params).slug);
}

export default async function StayPage({ params }: PageProps<"/stays/[slug]">) {
  return <ItemPage type="stay" slug={(await params).slug} />;
}
