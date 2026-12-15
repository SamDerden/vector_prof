import test from "node:test";
import assert from "node:assert/strict";
import { readWorkshopLiveApproval } from "./workshop-live-approval.mjs";
const revision="a".repeat(40);
const env={VECTOR_CONFIRM_WORKSHOP_LIVE:"true",VECTOR_CONFIRM_WORKSHOP_GATEWAY_BUDGET:"true",VECTOR_WORKSHOP_GATEWAY_APPROVAL_REF:"GW-APPROVAL-123",VECTOR_WORKSHOP_EXPECTED_REVISION:revision};
test("requires explicit product and Gateway owner approval, documented reference and exact revision",()=>{
 assert.deepEqual(readWorkshopLiveApproval(env),{revision});
 for(const key of Object.keys(env))assert.throws(()=>readWorkshopLiveApproval({...env,[key]:""}));
 assert.throws(()=>readWorkshopLiveApproval({...env,VECTOR_CONFIRM_WORKSHOP_GATEWAY_BUDGET:"false"}));
 assert.throws(()=>readWorkshopLiveApproval({...env,VECTOR_WORKSHOP_EXPECTED_REVISION:"main"}));
 assert.throws(()=>readWorkshopLiveApproval({...env,VECTOR_WORKSHOP_GATEWAY_APPROVAL_REF:"\nsecret"}));
});
