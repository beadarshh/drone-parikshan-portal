import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { roleHome, roleLabel } from "@/config/auth";
import { logout } from "@/app/auth/actions";

const loginButton =
  "rounded bg-gov-navy px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-white no-underline shadow-sm hover:bg-gov-deep";
const registerButton =
  "rounded bg-accent px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-white no-underline shadow-sm hover:bg-accent-dark";

export function SignedOutButtons() {
  return (
    <>
      <Link href="/login" className={loginButton}>
        Login
      </Link>
      <Link href="/register" className={registerButton}>
        Register
      </Link>
    </>
  );
}

// Login and Register for visitors; Dashboard and Logout for people who are signed in. It reads the session,
// so it is rendered inside <Suspense>.
export default async function AuthButtons() {
  const user = await getCurrentUser();
  if (!user) return <SignedOutButtons />;

  return (
    <>
      <span className="hidden max-w-[12rem] truncate text-[11px] text-ink lg:inline" title={`${user.name} (${roleLabel[user.role]})`}>
        {user.name}
      </span>
      <Link href={roleHome[user.role]} className={loginButton}>
        Dashboard
      </Link>
      <form action={logout}>
        <button type="submit" className={registerButton}>
          Logout
        </button>
      </form>
    </>
  );
}
