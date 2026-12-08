const test=require('node:test');
const assert=require('node:assert/strict');
const {validateEvent}=require('../src/utils/analytics-input');
const eventId='c07fe9cd-b4a2-423f-9ea9-cc5dcd0665bc';
test('statistiques limitées aux pages et actions publiques sans texte personnel',()=>{
 assert.deepEqual(validateEvent({eventId,type:'page_view',page:'home',target:'secret'}),[eventId,'page_view','home','']);
 assert.deepEqual(validateEvent({eventId,type:'click',page:'home',target:'whatsapp',email:'ignored'}),[eventId,'click','home','whatsapp']);
 for(const change of [{eventId:'invalid'},{page:'client-space'},{type:'private'},{type:'click',target:'https://example.com/private'}]) assert.throws(()=>validateEvent({eventId,type:'page_view',page:'home',...change}),{statusCode:400});
});
