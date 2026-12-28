import { alertStatus } from "@/lib/schemas";
import { updateStatus } from "@/lib/update-status";

export async function PATCH(request: Request, context: RouteContext<"/api/alerts/[id]">) {
  const { id } = await context.params;
  return updateStatus(request, "alerts", id, alertStatus);
}
