(async function(){
'use strict';
if(!window.THREE){document.body.insertAdjacentHTML('beforeend','<div id="err">The 3D engine could not load. Check your connection and reload the page.</div>');window.__explorerReady=true;return;}
const $=s=>document.querySelector(s);
const V3=THREE.Vector3, DEG=Math.PI/180, TAU=Math.PI*2;
const AU_KM=149597870.7, GM_SUN=1.32712440018e11;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t);};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const FMT=[];const fmt=(n,d=0)=>(FMT[d]||(FMT[d]=new Intl.NumberFormat('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}))).format(n); // one formatter per precision: creating one per call is slow
// The explorer is built while the title screen is up. Between the big build steps it hands control back to the browser for a moment,
// so the title animation and the human check keep running instead of freezing for seconds (most noticeable in Chrome).
const YC=new MessageChannel(),YQ=[];YC.port1.onmessage=()=>{const r=YQ.shift();if(r)r();}; // a message, not a timer: timers are slowed to once a second in background tabs
// each yield also moves the start-up screen's progress bar on by one built part (app/js/boot.js)
const LOADER=window.__boot&&window.__boot.step?window.__boot:{step(){},stage(){},mark(){}};
const yieldUI=()=>new Promise(r=>{LOADER.step();if(window.scheduler&&scheduler.yield)scheduler.yield().then(r);else{YQ.push(r);YC.port2.postMessage(0);}});

