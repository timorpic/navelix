// Compatibility alias. All operations are scoped to the authenticated user.
import { withRequestLogging } from "@/lib/logging/request";
import { GETHandler, POSTHandler, PUTHandler } from "../../user/telegram/handlers";

export const GET = withRequestLogging("/api/admin/telegram", GETHandler);
export const PUT = withRequestLogging("/api/admin/telegram", PUTHandler);
export const POST = withRequestLogging("/api/admin/telegram", POSTHandler);
