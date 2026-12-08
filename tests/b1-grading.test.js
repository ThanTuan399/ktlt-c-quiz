import test from 'node:test';
import assert from 'node:assert/strict';
import {gradeFill,gradeEssay} from '../frontend/b1-grading.js';
test('fill gives immediate neutral/red/green, normalizes case and spaces',()=>{
 const q={a:'was sent'};assert.equal(gradeFill('',q,3),'empty');assert.equal(gradeFill('was sen',q,3),'wrong');assert.equal(gradeFill(' WAS  SENT ',q,3),'correct');
 assert.equal(gradeFill('anything',{a:null},3),'unknown');assert.equal(gradeFill('a b c d',{a:'a b c d'},3),'wrong');
});
test('essay ignores designated names, case, punctuation, whitespace',()=>{
 const r=gradeEssay('Hi Minh Anh, I have to work. Best wishes, Nam','Hi George, I have to work. Best wishes, Tuan',['George','Tuan']);assert.equal(r.score,100);assert.equal(r.pass,true);
});
test('strictly greater than 80 percent, not equal',()=>{
 assert.equal(gradeEssay('a b c d x','a b c d e').score,80);assert.equal(gradeEssay('a b c d x','a b c d e').pass,false);
 assert.equal(gradeEssay('a b c d e f g h i x','a b c d e f g h i j').pass,true);
});
test('omissions, extras, ordinary capitalized words and blank essays are penalized',()=>{
 assert.equal(gradeEssay('','I have to work').pass,false);
 assert.equal(gradeEssay('have to work','I have to work').score,75);
 assert.equal(gradeEssay('a b c d e f','a b c d e').score,100*5/6);
 assert.ok(gradeEssay('I have to walk','I have to work').score<100);
 assert.ok(gradeEssay('a b c d','a b c d e f g h i j').score<80);
 assert.equal(gradeEssay('x '.repeat(601),'x').tooLong,true);
});
