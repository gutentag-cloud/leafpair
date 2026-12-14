import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ranker,matchesISBN} from './search.js'
import {editions} from './chinese.js'
test('traditional and simplified titles outrank suggestions',()=>{
 for(const q of ['神與人之間','神与人之间','《神與人之間》']){
  const rank=ranker(q,'')
  assert.equal(rank({title:'韓湘子'}),0)
  assert.equal(editions.filter(rank).length,2)
  assert.ok(rank(editions[1])>rank({title:'神與人之間：導讀'}))
 }
 assert.ok(ranker('谷崎润一郎','')(editions[1]))
 assert.ok(matchesISBN(['9780375704024'],'0375704027'))
 assert.ok(!matchesISBN(['9780375704024'],'9789620455988'))
})
