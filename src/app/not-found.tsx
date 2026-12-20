import { Suspense } from "react";
import Link from "next/link";
import TopBar from "@/components/shell/TopBar";
import Header from "@/components/shell/Header";
import Navbar from "@/components/shell/Navbar";
import Footer from "@/components/shell/Footer";
import InnerPage from "@/components/shell/InnerPage";

// "Page not found", shown inside the website frame.
export default function NotFound() {
  return (
    <>
      <TopBar />
      <Header />
      <Suspense fallback={<div className="h-[3.25rem] bg-gov-blue" />}>
        <Navbar />
      </Suspense>
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <InnerPage title="Page not found">
          <div className="max-w-2xl rounded border border-line bg-surface-alt p-6">
            <p className="text-base text-ink">The page you are looking for does not exist or has moved.</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded bg-t23-blue px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-t23-blue-dark"
            >
              Back to home
            </Link>
          </div>
        </InnerPage>
      </main>
      <Footer />
    </>
  );
}
