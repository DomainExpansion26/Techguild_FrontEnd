/**
 * Integration boundary for Subscription & Add-on actions.
 *
 * Currently there is no subscription/checkout endpoint defined in
 * `src/services/api/endpoints.js`. Replace these placeholder handlers with
 * real API calls once backend subscription endpoints are available.
 */

export async function requestPlanUpgrade({ planId, billingCycle, selectedAddonIds = [] }) {
  // TODO: Wire to backend subscription checkout API when available in ENDPOINTS.
  return {
    integrated: false,
    planId,
    billingCycle,
    selectedAddonIds,
    message:
      "Subscription checkout is not yet connected to a live payment backend. Your plan selection has been previewed locally.",
  };
}

export async function requestAddonToggle({ addonId, added, billingCycle }) {
  // TODO: Wire to backend add-on selection API when available in ENDPOINTS.
  return {
    integrated: false,
    addonId,
    added,
    billingCycle,
  };
}
