const test=require('node:test');
const assert=require('node:assert/strict');
const {validatePublication}=require('../src/utils/publication-input');
const good={title:' Nouvelle zone ',body:' Nous arrivons bientôt. ',category:'news',published:false};
test('accepte brouillons, articles publiés et photos facultatives',()=>{
 assert.deepEqual(validatePublication(good),['Nouvelle zone','news','Nous arrivons bientôt.',false,null]);
 assert.equal(validatePublication({...good,published:true,category:'advice'})[3],true);
});
test('refuse textes vides ou excessifs, catégories et photos invalides',()=>{
 for(const patch of [{title:''},{body:' '},{title:'a'.repeat(161)},{body:'a'.repeat(12001)},{category:'incident'},{published:'false'},{photo:'https://example.com/photo.jpg'}]) assert.throws(()=>validatePublication({...good,...patch}),{statusCode:400});
});
test('la liste publique et les photos publiques excluent les brouillons',async()=>{
 const dbPath=require.resolve('../src/config/database');const previous=require.cache[dbPath];const queries=[];
 require.cache[dbPath]={id:dbPath,filename:dbPath,loaded:true,exports:{query:async(sql)=>{queries.push(sql);return [];}}};
 try {
  const c=require('../src/controllers/publications.controller');
  await c.list({}, {json(){}});
  assert.match(queries[0],/WHERE published = TRUE/);
  await assert.rejects(c.photo({params:{id:'1'}},{}),{statusCode:404});
  assert.match(queries[1],/AND published = TRUE/);
  await c.listAdmin({}, {json(){}});
  assert.doesNotMatch(queries[2],/WHERE published/);
 } finally {delete require.cache[require.resolve('../src/controllers/publications.controller')];if(previous)require.cache[dbPath]=previous;else delete require.cache[dbPath];}
});
