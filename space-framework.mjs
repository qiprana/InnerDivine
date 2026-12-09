/* Reusable local-first profile/session service. No UI or app-specific data keys. */
import {createVault} from './private-indexed-vault.mjs';
export function createSpaceFramework({databaseName='InnerDivineDB',defaultMinutes=15,onLock=()=>{},onChange=()=>{},channelName=databaseName+'-sessions'}={}){
 const vault=createVault({databaseName});
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel(channelName):null;
 let epoch=0,timer=null,lastActivity=0,draft=null,lockMinutes=defaultMinutes;
 function active(){return vault.active();}
 function emit(type){onChange({type,profile:active()});}
 function touch(){if(!active())return;lastActivity=Date.now();clearTimeout(timer);timer=setTimeout(()=>lock('Your space has been locked after inactivity.'),lockMinutes*60000);}
 function checkExpiry(){if(active()&&Date.now()-lastActivity>=lockMinutes*60000){lock('Your space has been locked after inactivity.');return false;}return !!active();}
 function lock(message='Your space is locked.',broadcast=true){const profile=active();epoch++;draft=null;clearTimeout(timer);vault.lock();if(profile&&broadcast)channel?.postMessage({type:'lock',id:profile.id});if(profile){onLock(message);emit('locked');}}
 function opened(profile){lockMinutes=[5,15,30,60].includes(vault.get('lockMinutes'))?vault.get('lockMinutes'):defaultMinutes;touch();emit('opened');return profile;}
 async function create(name,pass){epoch++;draft=null;return opened(await vault.create(name,pass));}
 async function unlock(id,pass){epoch++;draft=null;return opened(await vault.unlock(id,pass));}
 function session(){
  const captured=epoch,profile=active();
  function valid(){return !!profile&&captured===epoch&&active()?.id===profile.id&&checkExpiry();}
  function assert(){if(!valid())throw Error('Open your personal space before saving.');}
  return Object.freeze({profile,valid,get(key,fallback){return valid()?(vault.get(key)??structuredClone(fallback)):structuredClone(fallback);},
   async set(key,value){assert();await vault.set(key,value);assert();channel?.postMessage({type:'changed',id:profile.id});},
   async patch(values){assert();await vault.patch(values);assert();channel?.postMessage({type:'changed',id:profile.id});},
   setDraft(value){assert();draft=structuredClone(value);},takeDraft(){assert();const value=draft;draft=null;return structuredClone(value);}});
 }
 async function setTimeoutMinutes(minutes){if(![5,15,30,60].includes(minutes))throw Error('Invalid timeout');await session().set('lockMinutes',minutes);lockMinutes=minutes;touch();}
 channel?.addEventListener('message',e=>{if(active()?.id===e.data?.id&&['lock','changed'].includes(e.data.type))lock('This space was changed or locked in another tab. Please open it again.',false);});
 return Object.freeze({active,session,list:vault.list,create,unlock,lock,touch,checkExpiry,setTimeoutMinutes,minutes:()=>lockMinutes,backup:vault.backup,restore:vault.restore,async close(){lock();channel?.close();await vault.close();}});
}
