const $=id=>document.getElementById(id);
const studentKey='ddg.student.v1';
export function studentCard(state,control,fold){
 const api=window.NeepuCharacters100,card=$('pass'),name=$('display-name'),year=$('year'),college=$('college');
 const departments=[...new Set(api.CHARACTERS.map(a=>a.dept))];
 for(const d of departments)college.add(new Option(d,d));
 const current=()=>api.CHARACTERS.find(a=>a.id===$('look').dataset.character)||api.CHARACTERS[0];
 let saved={},draft=false;
 try{saved=JSON.parse(localStorage.getItem(studentKey))||{}}catch{}
 let nickname=api.loadSavedProfile()?.nickname||'东电旅人';
 let grade=Array.from(year.options).some(o=>o.value===saved.year)?saved.year:'大一';
 let dept=departments.includes(saved.college)?saved.college:'';
 function display(){
   $('traveler').textContent=nickname;
   $('student-line').textContent=grade+'·'+(dept||current().dept);
   $('pass-button').title=nickname+' · '+grade+' · '+(dept||current().dept)+'　编辑名片'
 }
 function open(resume=false){
   if(document.querySelector('dialog[open]'))return;
   fold();control.cancel();
   if(!resume){name.value=nickname;year.value=grade;college.value=dept}
   name.setCustomValidity('');
   const ch=current(),img=$('pass-face');
   img.getContext('2d').clearRect(0,0,img.width,img.height);api.renderPortrait(img,ch);
   college.options[0].textContent=ch.dept+'（默认）';
   $('pass-status').textContent='';
   card.showModal();$('pass-close').focus()
 }
 $('pass-button').onclick=()=>open();
 $('pass-close').onclick=()=>card.close();
 $('restyle').onclick=()=>{draft=true;card.close();$('look').click()};
 $('closet').addEventListener('close',()=>{
   // The legacy chooser uses the nickname from startup. Carry later edits forward.
   const ch=current(),old=api.loadSavedProfile();
   if(old&&old.nickname!==nickname)api.saveProfile(nickname,ch.gender,ch.id);
   display();
   if(draft){draft=false;open(true)}
 });
 name.oninput=()=>name.setCustomValidity('');
 $('pass-form').onsubmit=e=>{
   e.preventDefault();const next=name.value.trim();
   if(!next){name.setCustomValidity('给角色起一个昵称吧。');name.reportValidity();return}
   nickname=next;grade=year.value;dept=college.value;
   const ch=current();api.saveProfile(nickname,ch.gender,ch.id);
   let persisted=api.loadSavedProfile()?.nickname===nickname;
   try{localStorage.setItem(studentKey,JSON.stringify({year:grade,college:dept}))}catch{persisted=false}
   display();
   if(!persisted){$('pass-status').textContent='仅本次有效，浏览器未保存。';return}
   card.close()
 };
 display()
}