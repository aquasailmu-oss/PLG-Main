import { itemMetadata, ItemPage } from "@/components/details/ItemPage";

export const revalidate = 60;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/services/[slug]">) {
  return itemMetadata("service", (await params).slug);
}

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  return <ItemPage type="service" slug={(await params).slug} />;
}
