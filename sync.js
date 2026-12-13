import {getDatabase,ref,onValue,runTransaction,child} from "firebase/database"
import {getAuth} from "firebase/auth"

// Each edit writes one record. Missing keys never mean "delete".
export function syncShelf(uid,read,accept,status){
 const db=getDatabase(),root=ref(db,"shelves/"+uid)
 let stopped=false,connected=false,remote=null,failed=false,scheduled=false
 const pending=new Set()
 const valid=()=>!stopped&&getAuth().currentUser?.uid===uid
 function schedule(){
  if(!valid()||scheduled)return
  scheduled=true
  queueMicrotask(()=>{scheduled=false;if(valid())merge()})
 }
 function merge(){
  if(failed)return
  if(!connected){status(navigator.onLine?"Connecting…":"Offline · saved here");return}
  if(!remote){status("Checking cloud…");return}
  try{
   const records=new Map(read().map(b=>[b.id,b]))
   let changed=false
   for(const [id,r] of Object.entries(remote)){
    if(!r||typeof r.p!=="string")throw Error()
    const old=records.get(id)
    if(!old||r.v>=(old._v||1)&&JSON.stringify(old)!==r.p){
      const book=JSON.parse(r.p)
      if(book.id!==id||typeof book.title!=="string"||r.v!==(book._v||1))throw Error()
      records.set(id,book);changed=true
    }
   }
   if(changed)accept([...records.values()].sort((a,b)=>(b._v||1)-(a._v||1)))
   for(const [id,b] of records){
    if(pending.has(id)||remote[id]?.v>=(b._v||1))continue
    if(!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw Error()
    const payload={v:b._v||1,p:JSON.stringify(b)}
    pending.add(id)
    runTransaction(child(root,id),old=>{
     if(!valid()||old?.v>=payload.v)return
     return payload
    },{applyLocally:false}).then(({snapshot})=>{
     if(!valid())return
     const value=snapshot.val()
     if(value&&(!remote[id]||remote[id].v<=value.v))remote[id]=value
    }).catch(fail).finally(()=>{pending.delete(id);schedule()})
   }
   status(pending.size?"Syncing…":"Synced ✓")
  }catch{fail()}
 }
 function fail(){if(valid()){failed=true;status("Sync failed · tap to retry")}}
 const connection=onValue(ref(db,".info/connected"),s=>{connected=s.val()===true;schedule()},fail)
 const watch=onValue(root,s=>{remote=s.val()||{};schedule()},fail)
 schedule()
 return {schedule,stop(){stopped=true;connection();watch()}}
}
