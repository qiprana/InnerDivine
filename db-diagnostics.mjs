const $=id=>document.getElementById(id);
async function inspect(){
 const db=await new Promise((resolve,reject)=>{const q=indexedDB.open('InnerDivineDB');q.onupgradeneeded=()=>{q.transaction.abort();reject(Error('No existing database on this origin.'));};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
 try{
 const rows=await new Promise((resolve,reject)=>{const t=db.transaction('profiles','readonly'),q=t.objectStore('profiles').getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
 const storage=await navigator.storage?.estimate?.().catch(()=>null);
 const persistent=await navigator.storage?.persisted?.().catch(()=>null);
 return {report:{database:db.name,version:db.version,stores:[...db.objectStoreNames],profiles:rows.length,records:rows.map((r,i)=>({record:i+1,version:r.version,iterations:r.iterations,ciphertextCharacters:typeof r.ciphertext==='string'?r.ciphertext.length:0,hasSalt:typeof r.salt==='string',hasIV:typeof r.iv==='string'})),estimatedOriginBytes:storage?.usage??null,estimatedQuotaBytes:storage?.quota??null,persistent:persistent??null},rows};
 }finally{db.close();}
}
function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function run(fn){try{const data=await inspect();fn(data);$('status').textContent='Inspection completed. No database changes made.';}catch(e){$('status').textContent=e.name+': '+e.message;}}
$('inspect').onclick=()=>run(x=>$('report').textContent=JSON.stringify(x.report,null,2));
$('export').onclick=()=>run(x=>download(x.report,'innerdivine-diagnostics.json'));
$('dump').onclick=()=>{if(confirm('Export every profile’s encrypted records? Profile names are visible in this file. Keep it private; this is for troubleshooting, not a normal backup.'))run(x=>download({format:'innerdivine-diagnostic-dump-v1',profiles:x.rows},'innerdivine-encrypted-db-dump.json'));};
