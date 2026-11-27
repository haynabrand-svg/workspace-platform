import BoxDetail from "./box-detail";

type PageProps = { params: Promise<{ id: string }> };

export default async function BoxDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <BoxDetail id={id} />;
}
