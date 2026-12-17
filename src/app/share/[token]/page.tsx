import { FamilyShareView } from "@/components/journey/FamilyShareView";

interface SharePageProps {
  params: Promise<{ token: string }>;
}

export default async function FamilySharePage({ params }: SharePageProps) {
  const { token } = await params;

  return <FamilyShareView token={token} />;
}
