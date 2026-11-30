'use strict';
const $ = id => document.getElementById(id);
const game=TT_GAME.createGame(window.TT_DATA?.entries||[]);
let round=0, lastTopic="";
const topicMode=()=>document.querySelector('input[name="topic-mode"]:checked').value;
const topicValue=()=>$("topic").value.trim();
function settings(){return [document.querySelector('input[name="difficulty"]:checked').value,$('hints-only').checked,Number($('length').value)];}
function update(){
 const mode=topicMode();$('custom-topic').hidden=mode!=='custom';let n=0,message='';
 if(mode==='random'){const topics=game.availableTopics(...settings());n=topics.length;message=n?'':'Зміни складність або довжину.';}
 else if(mode==='custom'&&!TT_GAME.topicKey(topicValue())){message='Введи тему українською.';}
 else{n=game.eligible(...settings(),mode==='custom'?topicValue():'').length;message=n<5?'Замало слів. Зміни тему або фільтри.':'';}
 $('pool').textContent=message;$('pool').hidden=!message;$('generate').disabled=mode==='random'?n===0:n<5;
}
function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x;}
function generate(){const mode=topicMode();let topic='';if(mode==='custom'){topic=topicValue();if(!TT_GAME.topicKey(topic))return;}if(mode==='random'){const available=game.availableTopics(...settings());if(!available.length)return;const choices=available.filter(t=>t.name!==lastTopic);topic=TT_GAME.shuffle(choices.length?choices:available)[0].name;lastTopic=topic;}const words=game.draw(...settings(),topic);if(words.length!==5)return;round++;$('round-topic').textContent=topic;$('round-title').textContent=`Раунд ${round}`;$('words').replaceChildren();words.forEach((entry,i)=>{
 const li=el('li','word'),top=el('div','word-top'),num=el('span','number',String(i+1).padStart(2,'0')),name=el('span','word-name',entry.word),btn=el('button','hint-button','Підказка'),hint=el('div','hint');
 hint.hidden=true;hint.id=`hint-${round}-${i}`;hint.append(el('div','',entry.hint||'Підказки немає.'));if(window.TT_DATA?.mode==='full'){const a=el('a','','Вікісловник');a.href='https://uk.wiktionary.org/wiki/'+encodeURIComponent(entry.word);a.target='_blank';a.rel='noopener noreferrer';hint.append(a);}
 btn.type='button';btn.setAttribute('aria-controls',hint.id);btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label',`Підказка до слова ${entry.word}`);btn.addEventListener('click',()=>{hint.hidden=!hint.hidden;btn.textContent=hint.hidden?'Підказка':'Сховати';btn.setAttribute('aria-expanded',String(!hint.hidden));});top.append(num,name,btn);li.append(top,hint);$('words').append(li);
 });}
TT_GAME.topicNames.forEach(name=>{const opt=document.createElement('option');opt.value=name;$('topic-suggestions').append(opt);});$('topic').addEventListener('input',update);$('topic').addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('generate').disabled){e.preventDefault();generate();}});$('generate').addEventListener('click',generate);document.querySelectorAll('input,select').forEach(e=>e.addEventListener('change',update));update();
