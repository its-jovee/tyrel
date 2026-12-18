import {CONFIG,LENGTH,replay} from './beach.js';
import {replay as replay81,CONFIG as original} from './v81/beach.js';
import {metrics as metrics81} from './v81/metrics.js';
import {replay as replay82,CONFIG as previous} from './v82/beach.js';
import {moments} from './moments.js';
import {tape} from './tape.js';

export function report(game,source='manual',prev={}){
 const {version,seed,settings,initial,inputs,events,changes,snapshots}=game;
 const {current,...legacy}=CONFIG;
 const old=version==='crabs-8.1',config=old?original:version==='crabs-8.2'?previous:version==='crabs-8.3'?legacy:CONFIG;
 return {version,seed,source,config,initial,settings,changes,tuned:!!changes.length,inputs,events,snapshots,
  ...moments(game,old?metrics81(game):undefined,config),dialogue:prev.dialogue||game.dialogue||[],cold:prev.cold??null,answers:prev.answers||{},transcript:prev.transcript||[]};
}
export function restore(raw){
 const old=raw.version==='crabs-8.1';
 if((!old&&!['crabs-8.2','crabs-8.3','crabs-8.4','crabs-8.5','crabs-8.6'].includes(raw.version))||!Array.isArray(raw.inputs)||!Number.isInteger(raw.seed))throw Error('Unsupported session');
 let recording;
 const player=(old?replay81:raw.version==='crabs-8.2'?replay82:replay)(raw,()=>recording.capture());
 player.s.length=old?original.sunset*original.hz:LENGTH;
 recording=tape(player.s);
 const game=player.until(player.s.length);
 return {game,recording,record:report(game,raw.source,raw)};
}
export function save(record){
 const link=document.createElement('a');
 const url=URL.createObjectURL(new Blob([JSON.stringify(record)],{type:'application/json'}));
 link.href=url;link.download='crabs-'+record.seed+'-'+Date.now()+'.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
