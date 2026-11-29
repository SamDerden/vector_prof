import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyAssistant, externalSources } from '../lib/assistant-ai.ts';
const context={question:'Сколько учиться?',profession_id:'prof_001',grade:9,history:[]};
test('OOD shadow and unaccepted versions cannot reject a relevant question',async()=>{
 const response=async()=>Response.json({label:'out_of_domain',model_version:'pilot'});
 assert.equal(await classifyAssistant(context,{ASSISTANT_OOD_MODE:'shadow',ASSISTANT_OOD_URL:'http://model.test'},response),'relevant');
 assert.equal(await classifyAssistant(context,{ASSISTANT_OOD_MODE:'enforce',ASSISTANT_OOD_URL:'http://model.test',ASSISTANT_OOD_ACCEPTED_VERSION:'reviewed'},response),'relevant');
 assert.equal(await classifyAssistant(context,{ASSISTANT_OOD_MODE:'enforce',ASSISTANT_OOD_URL:'http://model.test',ASSISTANT_OOD_ACCEPTED_VERSION:'pilot'},response),'out_of_domain');
});
test('external search disabled by default; enabled results require exact HTTPS allowlist',async()=>{
 let calls=0;const search=async()=>{calls++;return Response.json({results:[{title:'ok',url:'https://university.test/path'},{title:'spoof',url:'https://university.test.evil.test/'},{title:'credentials',url:'https://user:pass@university.test/'},{title:'http',url:'http://university.test/'},{title:'loopback',url:'https://127.0.0.1/'}]});};
 assert.deepEqual(await externalSources(context,{},search),[]);assert.equal(calls,0);
 const sources=await externalSources(context,{ASSISTANT_EXTERNAL_SEARCH:'true',ASSISTANT_SEARCH_URL:'https://search.test',ASSISTANT_SEARCH_DOMAINS:'university.test'},search);
 assert.equal(sources.length,1);assert.equal(sources[0].verified,false);assert.ok(sources[0].accessed_at);
});
