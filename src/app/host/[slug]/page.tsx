import { Suspense } from "react";
import { redirect } from "next/navigation";

// Older address of a site's website. It now lives at /sites/<name>.
export default function HostRedirect({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={null}>
      <Redirect params={params} />
    </Suspense>
  );
}

async function Redirect({ params }: { params: Promise<{ slug: string }> }): Promise<null> {
  const { slug } = await params;
  redirect(`/sites/${encodeURIComponent(slug)}`);
  return null;
}
