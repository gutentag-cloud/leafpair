import {test} from 'node:test'
import assert from 'node:assert/strict'
import {names,labels,matches} from './organize.js'
test('labels accept multiple scripts and deduplicate',()=>{
 assert.deepEqual(labels(' Fiction， 旅遊、fiction , ,Ｆｉｃｔｉｏｎ'),['Fiction','旅遊'])
 assert.deepEqual(names([{tags:['Japan']},{tags:['japan']},{}],'tags'),['Japan'])
})
test('shelf and tag filters work together and accept earlier records',()=>{
 const b={customShelves:['Home','Book club'],tags:['文學','Modern']}
 assert.ok(matches(b,{customShelves:'book club',tags:'文學'}))
 assert.ok(!matches(b,{customShelves:'Home',tags:'Other'}))
 assert.ok(matches({},{}))
 assert.ok(!matches({},{tags:'Modern'}))
})
