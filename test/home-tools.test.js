const test=require('node:test');
const assert=require('node:assert/strict');
test('recherche les quartiers sans tenir compte des accents et de la casse',async()=>{
 const {matchCoverage}=await import('../frontend/src/lib/home-tools.mjs');
 const zones=[{name:' Quartier École ',status:'covered'},{name:'Katindo',status:'coming_soon'}];
 assert.deepEqual(matchCoverage(zones,' ECOLE '),[zones[0]]);
 assert.deepEqual(matchCoverage(zones,'kat'),[zones[1]]);
 assert.deepEqual(matchCoverage(zones,''),[]);
 assert.deepEqual(matchCoverage(zones,'inconnu'),[]);
});
test('compare les offres actives et ne promet pas un bouquet trop faible',async()=>{
 const {comparePlans}=await import('../frontend/src/lib/home-tools.mjs');
 const plans=[{id:1,name:'Basic',bandwidth_mbps:5,monthly_price_usd:10,is_active:1},{id:2,name:'Plus',bandwidth_mbps:10,monthly_price_usd:20,is_active:1},{id:3,name:'Masqué',bandwidth_mbps:100,monthly_price_usd:1,is_active:0},{id:4,name:'Autre',bandwidth_mbps:100,monthly_price_usd:1,is_active:1}];
 assert.equal(comparePlans(plans,2,'video').recommendation.id,2);
 assert.equal(comparePlans(plans,2,'intensive').recommendation,null);
 assert.equal(comparePlans(plans,1,'basic').recommendation.id,1);
 assert.equal(comparePlans([],2,'video').recommendation,null);
 assert.deepEqual(comparePlans(plans,0,'basic').plans,[]);
 assert.deepEqual(comparePlans(plans,2,'invalid').plans,[]);
 assert.equal(plans[0].id,1);
});
