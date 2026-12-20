// Screen, touch and device details the User-Agent no longer carries. The browser
// writes them (components/client-context.tsx) and lib/caller.ts passes them on to
// Testkart, whose helpers/orderClientInfo.tsx reads s, tp, m and pv.
export const CLIENT_CONTEXT_COOKIE = "ta_cctx"
