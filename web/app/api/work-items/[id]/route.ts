import { workItemStatus } from "@/lib/schemas";
import { updateStatus } from "@/lib/update-status";

export async function PATCH(request: Request, context: RouteContext<"/api/work-items/[id]">) {
  const { id } = await context.params;
  return updateStatus(request, "work_items", id, workItemStatus);
}
