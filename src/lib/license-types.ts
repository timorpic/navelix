/**
 * 许可载荷与特性键的零依赖共享契约。
 *
 * 服务端验签、门禁与客户端授权展示共用同一形状；本模块不得引入数据库、
 * Node 内置模块或业务单例，以便客户端安全导入。
 */

export type LicensePlan = "pro_lifetime" | "pro_annual" | "team_enterprise";

export interface LicensePayload {
  licenseId: string;
  customer: string;
  email: string;
  plan: LicensePlan;
  /** 例如 ["brand_customization", "custom_code_injection", "s3_backup", "all"] */
  features: string[];
  issuedAt: number;
  /** 0 表示终身买断永久有效。 */
  expiresAt: number;
  maxSeats?: number;
  /** 绑定的机器/安装指纹；"*" 或留空表示不限制。 */
  fingerprint?: string;
}

/** 授权载荷中出现的稳定特性键。 */
export const LICENSE_FEATURES = {
  brandCustomization: "brand_customization",
  customCodeInjection: "custom_code_injection",
  s3Backup: "s3_backup",
  linkStatusMonitor: "link_status_monitor",
} as const;

export type LicenseFeature = (typeof LICENSE_FEATURES)[keyof typeof LICENSE_FEATURES];
