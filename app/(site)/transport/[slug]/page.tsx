import { itemMetadata, ItemPage } from "@/components/details/ItemPage";

export const revalidate = 60;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/transport/[slug]">) {
  return itemMetadata("vehicle", (await params).slug);
}

export default async function VehiclePage({ params }: PageProps<"/transport/[slug]">) {
  return <ItemPage type="vehicle" slug={(await params).slug} />;
}
