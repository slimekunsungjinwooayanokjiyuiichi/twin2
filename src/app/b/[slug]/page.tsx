import type { Metadata } from "next";
import Unboxing from "@/components/Unboxing";

export async function generateMetadata(): Promise<Metadata> {
  const title = "Someone packed a little box for you";
  const description = "A warm little parcel, sealed with care. Open it when you're ready.";
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary", title, description },
    robots: { index: false, follow: false },
  };
}

export default async function BoxPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Unboxing slug={slug} />;
}
