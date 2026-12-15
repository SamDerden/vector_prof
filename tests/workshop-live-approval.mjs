// The operator must verify the actual Gateway-owner approval before dispatch.
// A reference is required for auditability; this parser does not grant authorization.
export function readWorkshopLiveApproval(env) {
 if(env.VECTOR_CONFIRM_WORKSHOP_LIVE!=="true"||env.VECTOR_CONFIRM_WORKSHOP_GATEWAY_BUDGET!=="true")throw Error("Product and Gateway budget authorization required");
 const revision=env.VECTOR_WORKSHOP_EXPECTED_REVISION??"";
 const approval=env.VECTOR_WORKSHOP_GATEWAY_APPROVAL_REF??"";
 if(!/^[a-f0-9]{40}$/.test(revision))throw Error("Exact expected production revision required");
 if(!/^[A-Za-z0-9][A-Za-z0-9_.:/-]{2,119}$/.test(approval))throw Error("Documented Gateway-owner approval reference required");
 return {revision};
}
