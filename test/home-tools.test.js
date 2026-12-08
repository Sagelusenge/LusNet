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
test('recommande les bouquets selon les appareils et les usages',async()=>{
 const {comparePlans}=await import('../frontend/src/lib/home-tools.mjs');
 const plans=[{id:1,name:'Basic Home',bandwidth_mbps:5,monthly_price_usd:15,is_active:1},{id:2,name:'Stream Plus',bandwidth_mbps:10,monthly_price_usd:20,is_active:1},{id:3,name:'Pro Ultra',bandwidth_mbps:30,monthly_price_usd:50,is_active:1},{id:4,name:'Masqué',bandwidth_mbps:100,monthly_price_usd:1,is_active:0},{id:5,name:'Autre',bandwidth_mbps:100,monthly_price_usd:1,is_active:1}];
 for (const [usage,basicMax,plusMax] of [['basic',5,10],['video',4,8],['intensive',3,6]]) {
   for(let count=1;count<=20;count++) {
     const result=comparePlans(plans,count,usage);
     assert.equal(result.recommendation.id,count<=basicMax?1:count<=plusMax?2:3,`${usage}: ${count} appareils`);
     assert.equal(result.exceedsCapacity,false);
     assert.equal(result.plans.length,3);
   }
 }
 assert.equal(comparePlans(plans,5,'basic').target,5);
 assert.equal(comparePlans(plans,3,'intensive').target,4.5);
 assert.equal(comparePlans([],2,'video').recommendation,null);
 assert.deepEqual(comparePlans(plans,0,'basic').plans,[]);
 assert.deepEqual(comparePlans(plans,2,'invalid').plans,[]);
 assert.equal(plans[0].id,1);
});
test('propose le débit maximal disponible si le besoin dépasse le catalogue',async()=>{
 const {comparePlans}=await import('../frontend/src/lib/home-tools.mjs');
 const plans=[{id:1,name:'Rapide',bandwidth_mbps:10,monthly_price_usd:20,is_active:1},{id:2,name:'Plus cher',bandwidth_mbps:5,monthly_price_usd:30,is_active:1},{id:3,name:'Même débit plus cher',bandwidth_mbps:10,monthly_price_usd:25,is_active:1}];
 const result=comparePlans(plans,20,'intensive');
 assert.equal(result.recommendation.id,1);
 assert.equal(result.target,30);
 assert.equal(result.exceedsCapacity,true);
});
