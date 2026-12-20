import Link from "next/link";
import InnerPage from "./InnerPage";

// Placeholder for pages that are built in a later step.
export default function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <InnerPage title={title}>
      <div className="max-w-2xl rounded border border-line bg-surface-alt p-6">
        <p className="text-base text-ink">{text}</p>
        <Link
          href="/"
          className="mt-4 inline-block rounded bg-t23-blue px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-t23-blue-dark"
        >
          Back to home
        </Link>
      </div>
    </InnerPage>
  );
}
