const test = require('node:test');
const assert = require('node:assert/strict');
const {validatePartner} = require('../src/utils/partner-input');
const logo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aC1sAAAAASUVORK5CYII=';
test('accepte un partenaire sans lien et conserve le logo en modification', () => {
  assert.deepEqual(validatePartner({name:' Test ',logo}), ['Test',null,logo]);
  assert.deepEqual(validatePartner({name:'Test',websiteUrl:'https://example.com'},true), ['Test','https://example.com',null]);
});
test('refuse les liens actifs, les identifiants dans une URL et les faux logos', () => {
  for (const websiteUrl of ['javascript:alert(1)','data:text/html,test','https://user:secret@example.com','pas un lien']) assert.throws(() => validatePartner({name:'Test',logo,websiteUrl}), {statusCode:400});
  for (const value of ['', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,YWJjZA==', 'data:image/png;base64,'+Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.alloc(300*1024)]).toString('base64')]) assert.throws(() => validatePartner({name:'Test',logo:value}),{statusCode:400});
  assert.throws(() => validatePartner({name:'',logo}),{statusCode:400});
  assert.throws(() => validatePartner({name:'Test'}),{statusCode:400});
});
