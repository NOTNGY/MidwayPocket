// IDs in most-recent-first order. At 31 heroes the largest possible record is 714 ASCII bytes.
function heroProgress(ids,write){
 let recent=[],cleared=new Set();
 function valid(xs){
   if(!Array.isArray(xs))return [];
   return Array.from(new Set(xs.filter(id=>ids.includes(id))));
 }
 function load(raw){
   let saved={};
   try{saved=JSON.parse(raw)||{}}catch(_){}
   recent=valid(saved.recent);
   cleared=new Set(valid(saved.cleared));
 }
 function save(){
   write(JSON.stringify({recent,cleared:Array.from(cleared)}));
 }
 return {
   load,
   list(){
     const order=recent.concat(ids.filter(id=>!recent.includes(id)));
     return order.filter(id=>!cleared.has(id)).concat(order.filter(id=>cleared.has(id)));
   },
   visit(id){
     if(!ids.includes(id)||recent[0]===id)return;
     recent=[id].concat(recent.filter(x=>x!==id));save();
   },
   toggle(id){
     if(!ids.includes(id))return;
     if(cleared.has(id))cleared.delete(id);else cleared.add(id);
     save();
   },
   reset(){recent=[];save()},
   done(id){return cleared.has(id)},
   count(){return cleared.size},
   sorted(){return recent.length>0}
 };
}
