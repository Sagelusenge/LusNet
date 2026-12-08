const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const env = require('../src/config/env');
const dbPath = require.resolve('../src/config/database');
const queries = [];
const users = new Map([
  [1,{id:1,full_name:'Admin test',role:'admin',is_active:1}],
  [2,{id:2,full_name:'Client test',role:'client',client_id:42,is_active:1}],
  [3,{id:3,full_name:'Désactivé',role:'admin',is_active:0}],
  [4,{id:4,full_name:'Caissier test',role:'cashier',is_active:1}]
]);
require.cache[dbPath] = {id:dbPath,filename:dbPath,loaded:true,exports:{
  query:async(sql,params=[])=>{
    queries.push({sql,params});
    if(sql.startsWith('SELECT id, full_name, role, client_id, is_active FROM users')) return users.has(Number(params[0])) ? [users.get(Number(params[0]))] : [];
    if(sql === 'SELECT * FROM clients WHERE id = ?') return [{id:42,full_name:'Mon client'}];
    if(!sql.trim().startsWith('SELECT')) throw new Error('Aucune écriture autorisée dans ces tests');
    return [];
  },
  getConnection:async()=>{throw new Error('Aucune connexion BD réelle autorisée');}
}};
const app = require('../src/app');
const token = (id, role='admin') => jwt.sign({id,role,clientId:999},env.jwt.secret,{expiresIn:'1h',algorithm:'HS256'});
const privatePaths=['/analytics/summary','/clients','/clients/42','/contracts','/contracts/balances','/contracts/equipment-status','/contracts/1','/invoices','/invoices/unpaid','/payments','/documents','/dashboard/summary','/equipment/kits','/users','/support/tickets','/reports/global.pdf','/publications/admin/all'];
test('les listes privées refusent visiteurs et clients sans lire les données métier',async()=>{
 for(const path of privatePaths){
  queries.length=0;
  await request(app).get('/api'+path).expect(401);
  assert.equal(queries.length,0,path);
  await request(app).get('/api'+path).set('Authorization','Bearer '+token(2)).expect(403);
  assert.ok(queries.every(q=>q.sql.includes('FROM users')),path);
 }
});
test('un client ne peut ni modifier ni supprimer les données administratives',async()=>{
 const mutations=[['post','/clients'],['put','/clients/1'],['delete','/clients/1'],['post','/contracts'],['put','/contracts/1'],['delete','/contracts/1'],['post','/contracts/1/suspend'],['post','/contracts/1/restore'],['patch','/contracts/1/status'],['post','/invoices/monthly'],['put','/invoices/1'],['delete','/invoices/1'],['post','/payments'],['put','/payments/1'],['delete','/payments/1'],['post','/documents'],['post','/partners'],['post','/publications'],['post','/coverage-zones'],['post','/users']];
 for(const [method,path] of mutations){
  queries.length=0;
  await request(app)[method]('/api'+path).set('Authorization','Bearer '+token(2)).send({}).expect(403);
  assert.ok(queries.every(q=>q.sql.includes('FROM users')),path);
 }
});
test('un administrateur conserve ses lectures et le caissier ses paiements',async()=>{
 for(const path of ['/clients','/invoices','/payments','/documents']) await request(app).get('/api'+path).set('Authorization','Bearer '+token(1)).expect(200);
 await request(app).get('/api/payments').set('Authorization','Bearer '+token(4)).expect(200);
 await request(app).delete('/api/clients/42').set('Authorization','Bearer '+token(4)).expect(403);
});
test('le compte actuel contrôle les droits et la portée client, pas les anciennes données JWT',async()=>{
 await request(app).get('/api/clients').set('Authorization','Bearer '+token(3)).expect(401);
 await request(app).get('/api/clients').set('Authorization','Bearer '+token(99)).expect(401);
 queries.length=0;
 const response=await request(app).get('/api/client-space/me').set('Authorization','Bearer '+token(2)).expect(200);
 assert.equal(response.body.data.client.id,42);
 const business=queries.filter(q=>!q.sql.includes('FROM users'));
 assert.ok(business.length>=5);
 assert.ok(business.every(q=>q.params[0]===42));
 assert.equal(response.headers['cache-control'],'no-store');
});
test('les pages publiques restent accessibles, le bootstrap public est fermé',async()=>{
 for(const path of ['/health','/plans','/coverage-zones','/partners','/publications']) await request(app).get('/api'+path).expect(200);
 queries.length=0;
 await request(app).post('/api/auth/register').send({fullName:'Test',password:'password123'}).expect(403);
 assert.equal(queries.length,0);
 await request(app).get('/api/inconnue').expect(404);
});
test('CORS accepte le site et refuse une origine inconnue',async()=>{
 const result=await request(app).get('/api/plans').set('Origin','https://lwasivanet.com').expect(200);
 assert.equal(result.headers['access-control-allow-origin'],'https://lwasivanet.com');
 await request(app).get('/api/plans').set('Origin','https://untrusted.example').expect(403);
});
test('les essais de connexion sont limités',async()=>{
 for(let i=0;i<30;i++) await request(app).post('/api/auth/login').send({email:'test@example.com',password:'invalide'}).expect(401);
 const response=await request(app).post('/api/auth/login').send({email:'test@example.com',password:'invalide'}).expect(429);
 assert.ok(response.headers['retry-after']);
});
