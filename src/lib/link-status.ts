/**
 * 链接探针状态的纯类型与判定。
 *
 * 展示组件、后台表格与轮询 Hook 共用；放在 lib 中避免后台组件为了类型
 * 或纯判定反向依赖工作区 Hook。
 */

export type LinkStatus = "online" | "slow" | "offline" | "checking" | "unknown";

export interface LinkProbeInfo {
  status: LinkStatus;
  latencyMs?: number;
  statusCode?: number;
}

export function getStatusType(status?: LinkStatus | LinkProbeInfo): LinkStatus {
  if (!status) return "unknown";
  if (typeof status === "string") return status;
  return status.status || "unknown";
}
