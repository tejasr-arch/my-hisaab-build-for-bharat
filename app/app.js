'use strict';
const $ = id => document.getElementById(id), H = window.Hisaab, KEY = 'my-hisaab-v1';
let entries = [], draftId = null, draftTranscript = '', recognition = null, mode = 'entry', listening = false;
const money = paise => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(paise / 100);
function toast(message) { $('toast').textContent=message; $('toast').hidden=false; clearTimeout(toast.timer); toast.timer=setTimeout(()=>$('toast').hidden=true,4500); }
try { const saved=JSON.parse(localStorage.getItem(KEY)||'[]'); if(!Array.isArray(saved)||saved.some(e=>!e.id||!Number.isSafeInteger(e.earnedPaise)||!Number.isSafeInteger(e.receivedPaise)||e.earnedPaise<0||e.receivedPaise<0||!/^\d{4}-\d{2}-\d{2}$/.test(e.date))) throw Error('Invalid saved records'); entries=saved; } catch(e) { $('storage-error').textContent='Saved records could not be loaded. Existing storage was left untouched; download/check your browser backup before saving.'; $('save').disabled=true; }
function range() { const today=H.localDate(); if($('period').value==='all') return ['','9999-12-31']; if($('period').value==='today')return[today,today]; const d=new Date(today+'T12:00:00'); d.setDate(d.getDate()-((d.getDay()+6)%7)); return[H.localDate(d),today]; }
function summary() { return H.summarize(entries,...range()); }
function render() {
 const s=summary(); $('balance').textContent=money(s.balancePaise); $('earned-total').textContent=money(s.earnedPaise); $('received-total').textContent=money(s.receivedPaise); $('summary-count').textContent=s.count?`${s.count} confirmed ${s.count===1?'entry':'entries'} in this period`:'No confirmed entries in this period';
 const container=$('entries'); container.replaceChildren(); const [from,to]=range();
 const shown=entries.filter(e=>e.date>=from&&e.date<=to).slice().reverse();
 if(!shown.length) { const p=document.createElement('p');p.className='empty';p.textContent='No confirmed entries in this period. Speak, review and confirm your first record.';container.append(p); }
 for(const e of shown) { const row=document.createElement('article');row.className='entry'; const info=document.createElement('div'),title=document.createElement('h3'),meta=document.createElement('p'),words=document.createElement('p'),amounts=document.createElement('div'),earned=document.createElement('strong'),received=document.createElement('p'); title.textContent=e.site;meta.textContent=`${e.date} · ${e.day==='half'?'Half day':e.day==='full'?'Full day':'Other work'}`;words.textContent=e.transcript; info.append(title,meta,words);amounts.className='entry-money';earned.textContent=`${money(e.earnedPaise)} earned`;received.textContent=`${money(e.receivedPaise)} received`;amounts.append(earned,received);row.append(info,amounts);container.append(row); }
}
function prepare() {
 const text=$('transcript').value.trim(); if(!text){toast('Speak or enter a work entry first.');return;}
 const p=H.parseSpeech(text);draftId=crypto.randomUUID();draftTranscript=text; $('entry-date').value=p.date;$('site').value=p.site;$('day').value=p.day;$('earned').value=p.earned;$('received').value=p.received;$('confirmed').checked=false;$('form-error').textContent='';$('warnings').textContent=p.warnings.join(' ');$('draft').hidden=false;$('draft').scrollIntoView({behavior:'smooth',block:'center'});
}
$('extract').onclick=prepare;
$('transcript').oninput=()=>{if(draftId){draftId=null;$('draft').hidden=true;}};
$('example').onclick=()=>{$('transcript').value=$('language').value==='hi-IN'?'आज आधा दिन काम किया। 400 रुपये कमाए और 200 रुपये मिले।':'Today I worked half a day. I earned 400 rupees and received 200 rupees.';prepare();toast('Fictional example loaded. No entry has been saved.');};
$('cancel').onclick=()=>{draftId=null;$('draft').hidden=true;};
$('entry-form').onsubmit=event=>{
 event.preventDefault();if(!draftId)return; if(!$('confirmed').checked){$('form-error').textContent='Check and confirm the details first.';return;}
 try { const item=H.validateEntry({id:draftId,date:$('entry-date').value,site:$('site').value,day:$('day').value,earned:$('earned').value,received:$('received').value,transcript:draftTranscript}); const next=H.appendEntry(entries,item); localStorage.setItem(KEY,JSON.stringify(next));entries=next;draftId=null;$('draft').hidden=true;$('transcript').value='';render();toast('Saved on this browser. / रिकॉर्ड सहेजा गया।'); } catch(e){$('form-error').textContent=e.message;}
};
$('period').onchange=render;
function speakSummary(){const s=summary(),hi=$('language').value==='hi-IN';const text=hi?`आपके रिकॉर्ड में ${s.count} एंट्री हैं। कमाई ${s.earnedPaise/100} रुपये। मिले ${s.receivedPaise/100} रुपये। अनुमानित बाकी ${s.balancePaise/100} रुपये।`:`Your records show ${s.count} entries. Earned ${s.earnedPaise/100} rupees. Received ${s.receivedPaise/100} rupees. Estimated remaining balance ${s.balancePaise/100} rupees.`; if('speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=$('language').value;speechSynthesis.speak(u);}toast(text);}
$('read-summary').onclick=speakSummary;
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
function capture(kind){
 if(!Recognition){$('speech-status').textContent='Live recognition is unavailable in this browser. Open Chrome on localhost, or use editable text input.';return;}
 if(listening){recognition.stop();return;}
 if(kind==='entry'&&$('transcript').value.trim()&&!window.confirm('Replace the current unsaved transcript with a new recording?'))return;
 mode=kind; recognition=new Recognition();recognition.lang=$('language').value;recognition.interimResults=true;recognition.continuous=false;recognition.maxAlternatives=1;
 recognition.onstart=()=>{listening=true;$('mic').classList.add('listening');$('mic').querySelector('strong').textContent='Listening… tap to stop / सुन रहे हैं';$('speech-status').textContent=kind==='summary'?'Ask “my summary” or “मेरा हिसाब”.':'Speak one entry: earned amount, then received amount.';};
 recognition.onresult=event=>{const text=Array.from(event.results).map(r=>r[0].transcript).join(' ');if(mode==='entry')$('transcript').value=text;const last=event.results[event.results.length-1];if(last.isFinal){if(mode==='summary'){if(/summary|balance|हिसाब|बाकी|कमाई|received|मिले|कितना/i.test(text)){speakSummary();}else toast('Ask “my summary” or “मेरा हिसाब”. No record was changed.');}else{prepare();$('speech-status').textContent='Speech captured. Review and confirm before saving.';}}};
 recognition.onerror=event=>{const messages={'not-allowed':'Microphone was blocked. Allow microphone access in Chrome, then retry.','no-speech':'No speech detected. Please tap and try again.','audio-capture':'No microphone found. Connect a microphone or type your entry.','network':'Recognition service unavailable. Check internet access or type your entry.','language-not-supported':'This recognition service does not support the selected language. Try English or editable text.'};$('speech-status').textContent=messages[event.error]||`Speech stopped (${event.error}). Your text is preserved.`;};
 recognition.onend=()=>{listening=false;$('mic').classList.remove('listening');$('mic').querySelector('strong').textContent='Tap to speak / बोलें';};
 try{recognition.start();}catch(e){$('speech-status').textContent='Could not start recognition. Retry or use text input.';listening=false;}
}
$('mic').onclick=()=>capture('entry');$('ask').onclick=()=>capture('summary');
if(!Recognition){$('speech-status').textContent='Live speech is not available here. Use Chrome on localhost. Text entry and examples still work.';}
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({app:'My Hisaab',exportedAt:new Date().toISOString(),entries},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='my-hisaab-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('clear').onclick=()=>{if(!entries.length)return;if(confirm('Delete all My Hisaab records from this browser? Download a backup first. This cannot be undone.')){try{localStorage.removeItem(KEY);entries=[];render();toast('Local records deleted.');}catch(e){$('storage-error').textContent='Could not delete local data.';}}};
render();
