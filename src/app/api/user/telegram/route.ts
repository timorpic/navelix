import { withRequestLogging } from "@/lib/logging/request";
import { GETHandler, POSTHandler, PUTHandler } from "./handlers";

export const GET = withRequestLogging("/api/user/telegram", GETHandler);
export const PUT = withRequestLogging("/api/user/telegram", PUTHandler);
export const POST = withRequestLogging("/api/user/telegram", POSTHandler);
