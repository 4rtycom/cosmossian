/* ================= AUDIO (cockpit cabin only) ================= */
let audio=null;
function audioCtx(){if(audio)return audio;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){} // iPhone: play even with the ringer switch on silent (Safari 17+)
  audio={ctx:new AC()};return audio;}

await yieldUI();
