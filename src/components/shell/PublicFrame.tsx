import { Suspense } from "react";
import TopBar from "./TopBar";
import Header from "./Header";
import Navbar from "./Navbar";
import Footer from "./Footer";

// The website's frame: top bar, header and blue menu bar above the page, and the footer below it.
export default function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopBar />
      <Header />
      <Suspense fallback={<div className="h-[3.25rem] bg-gov-blue" />}>
        <Navbar />
      </Suspense>
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer />
    </>
  );
}
