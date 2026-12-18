// The portable artifact embeds only the demo inputs. Private files still
// use the local picker, and the HTTP build loads exports from sessions/.
export async function recordingFile(name){
 if(!/^[^/\\]+\.json$/i.test(name))throw Error('Choose a local JSON recording.');
 if(typeof EMBEDDED_RECORDINGS!=='undefined'){
  if(!Object.hasOwn(EMBEDDED_RECORDINGS,name))throw Error('Open this recording with Open JSON.');
  return EMBEDDED_RECORDINGS[name];
 }
 const res=await fetch('sessions/'+encodeURIComponent(name));
 if(!res.ok)throw Error('Recording unavailable.');
 return res.json();
}
