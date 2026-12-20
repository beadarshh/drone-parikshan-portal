import MinimalBar from "@/components/shell/MinimalBar";

// Login and register: no website header, just a slim bar with a way back.
export default function AuthPagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MinimalBar />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
    </>
  );
}
