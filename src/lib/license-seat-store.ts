import { enabledAccountCount } from "./account-count.ts";
import { getLicenseStatus } from "./license.ts";
import { assertSeatCapacity, licenseSeatLimit } from "./license-seats.ts";

export { enabledAccountCount } from "./account-count.ts";

/** Caller must hold a write transaction across this check and the account write. */
export function assertAccountSeatAvailable(): void {
  const status = getLicenseStatus();
  if (status.isPro && status.payload) {
    assertSeatCapacity(enabledAccountCount(), licenseSeatLimit(status.payload));
  }
}
