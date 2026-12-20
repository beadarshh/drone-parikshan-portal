import { redirect } from "next/navigation";

// The operator's dashboard lives at /app/dashboard.
export default function OperatorHome() {
  redirect("/app/dashboard");
}
