import { getCurrentUser } from "@/lib/auth";
import { pendingCounts } from "@/lib/pending";

// The numbers beside the dashboard menu, read again as time passes so a new request shows up without a reload.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({}, { status: 401 });
  return Response.json(await pendingCounts(user), { headers: { "Cache-Control": "no-store" } });
}
