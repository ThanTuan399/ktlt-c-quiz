import {gradeFill,gradeEssay,wordTokens} from './b1-grading.js';
const $=s=>document.querySelector(s), app=$('#app'), nav=$('#nav');
const labels={R1:'Thông báo',R2:'Nối thông tin',R3:'Đúng / sai',R4:'Đọc hiểu',R5:'Điền từ',W1:'Viết lại câu',W2:'Email 35–45 từ',W3:'Thư / truyện 100 từ',L1:'Chọn tranh',L2:'Trắc nghiệm',L3:'Điền thông tin',L4:'Yes / No'};
const starter=[
{id:'starter-R1',part:'R1',title:'Fitness class',kind:'choice',source:'Giáo trình 218 trang, tr. 11',text:"This week's fitness class will be half an hour earlier, at 6.30 pm, and in the sports hall, not the gym! Next week's class will be back in the gym at the usual time.",qs:[{n:1,options:["The fitness class will only last for half an hour this week.","There won't be a fitness class next week.","The fitness class will be somewhere different this week."],a:'C'}]},
{id:'starter-W1',part:'W1',title:'Shopping for clothes',source:'Giáo trình 218 trang, tr. 64',kind:'fill',maxWords:3,qs:[{n:1,prompt:'Last week, someone sent Alice an advertisement for a new clothes website.\nLast week, Alice ___ an advertisement for a new clothes website.',a:'was sent'},{n:2,prompt:"The website had a sale, so Alice bought a dress.\nThere ___ on the website, so Alice bought a dress.",a:'was a sale'},{n:3,prompt:"The dress was too short for Alice.\nThe dress wasn't ___ for Alice.",a:'long enough'}]},
{id:'starter-W2',part:'W2',title:'Brian — Coffee shop',source:'Giáo trình 218 trang, tr. 70 · Bài mẫu biên soạn',kind:'essay',qs:[{n:1,title:'Brian',prompt:"You arranged to go to a coffee shop with your friend Brian on Friday evening, but now you aren’t free. Write an email to Brian. Apologise, explain why you can't go and suggest another arrangement. Write 35–45 words.",model:"Hi Brian,\nI'm really sorry that I can't go to the coffee shop with you on Friday evening because I have to work. Are you free on Sunday afternoon? We could go there together then.\nBest wishes, Tuan",names:['Brian','Tuan']}]},
{id:'starter-W3',part:'W3',title:'Family problems',source:'Đề cương 14 trang, tr. 8 · Bài mẫu tham khảo đã chỉnh chính tả',kind:'essay',qs:[{n:1,title:'Family problems',prompt:'Your friend had an argument with their dad and was annoyed by their little sister at a family party. Describe your relationship with your family and give advice. Write about 100 words.',model:"Hi Linh,\nI'm sorry to hear about your problems with your family. I usually get on really well with my parents, although we don't agree about everything and we sometimes have arguments. I've only got one brother, and we are very different. We don't have much in common, but I'm fond of him and we don't often argue. I think you should avoid having serious discussions with your dad if you never agree. Little sisters can be difficult, but just be patient. I'm sure you'll get on better when she grows up.\nTake care and write soon,\nTuan",names:['Linh','Tuan']}]},
{id:'starter-L3',part:'L3',title:'Training session for new sales assistants',source:'Giáo trình tr. 103, đáp án đề cương tr. 12',kind:'fill',audio:true,qs:[{n:1,prompt:'The training manager is called Mandy ___.',a:'Hickets'},{n:2,prompt:'New assistants will work on the ___ floor.',a:'ground'},{n:3,prompt:'Part-time workers have a rest day on ___ every week.',a:'Thursday'}]}
];
let bank=starter, part='home', groupId='', audioUrl='', wrongOnly=false, state={answers:{},mistakes:{}};
try{const stored=JSON.parse(localStorage.getItem('english-b1-state-v1')||'null');if(stored&&stored.answers&&stored.mistakes)state=stored;}catch{}
function save(){try{localStorage.setItem('english-b1-state-v1',JSON.stringify(state));}catch{notify('Không lưu được tiến độ trong trình duyệt. Bản hiện tại vẫn dùng được.');}}
function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el}
function button(text,fn,cls){const b=node('button',text,cls);b.type='button';b.onclick=fn;return b}
function notify(s){const el=$('#notice');el.hidden=!s;el.textContent=s||''}
function key(g,q){return g.id+':'+q.n}
function value(g,q){return state.answers[key(g,q)]||''}
function remember(g,q,v,status){const k=key(g,q);state.answers[k]=v;if(status==='wrong')state.mistakes[k]=true;else if(status==='correct')delete state.mistakes[k];save()}
function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('english-b1-bank-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('banks');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);})}
async function loadBank(){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('banks','readonly'),r=tx.objectStore('banks').get('current');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);tx.oncomplete=()=>d.close();});}
async function storeBank(b){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('banks','readwrite');tx.objectStore('banks').put(b,'current');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>{d.close();reject(tx.error)};tx.onabort=()=>{d.close();reject(tx.error)};});}
function validate(data){
 const groups=Array.isArray(data)?data:data?.groups;
 if(!Array.isArray(groups)||!groups.length||groups.length>3000)throw Error('Ngân hàng phải có groups (1–3000 nhóm).');
 const ids=new Set();
 for(const g of groups){
  if(!g||typeof g.id!=='string'||!g.id||ids.has(g.id)||!Object.hasOwn(labels,g.part)||typeof g.title!=='string'||!['choice','matching','fill','essay','recall','reference'].includes(g.kind)||!Array.isArray(g.qs)||g.qs.length>300)throw Error('Nhóm không hợp lệ: '+String(g?.id));
  ids.add(g.id);const ns=new Set();
  for(const q of g.qs){
   if(!q||!['string','number'].includes(typeof q.n)||ns.has(String(q.n))||(q.a!=null&&typeof q.a!=='string')||(q.alts!=null&&(!Array.isArray(q.alts)||q.alts.some(x=>typeof x!=='string')))||(q.names!=null&&(!Array.isArray(q.names)||q.names.some(x=>typeof x!=='string')))||(q.model!=null&&typeof q.model!=='string')||(q.options!=null&&(!Array.isArray(q.options)||q.options.length>8||q.options.some(x=>typeof x!=='string'))))throw Error('Câu không hợp lệ trong '+g.id);
   ns.add(String(q.n));
   if(['choice','matching'].includes(g.kind)&&q.a!=null&&!letters(g,q).includes(q.a))throw Error('Đáp án ngoài phạm vi tại '+g.id+' câu '+q.n);
  }
  if(g.scans!=null&&(!Array.isArray(g.scans)||g.scans.some(s=>!s||typeof s.image!=='string'||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/.test(s.image))))throw Error('Ảnh không hợp lệ trong '+g.id);
 }
 return groups;
}
function letters(g,q){return 'ABCDEFGH'.slice(0,g.kind==='matching'?8:q.options?.length||Math.max(2,Math.min(4,Number(q.optionCount)||3)))}
function renderNav(){nav.replaceChildren();for(const [prefix,title] of [['R','Reading'],['W','Writing'],['L','Listening']]){nav.append(node('h3',title));for(const id of Object.keys(labels).filter(x=>x[0]===prefix)){const n=bank.filter(g=>g.part===id).reduce((a,g)=>a+g.qs.length,0);nav.append(button(id[1]+' · '+labels[id]+' ('+n+')',()=>go(id),part===id?'active':''));}}}
function go(p){if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=''}part=p;groupId='';wrongOnly=false;render();window.scrollTo(0,0)}
function renderHome(){
 app.replaceChildren(node('div','ÔN TẬP B1','eyebrow'),node('h1','Luyện đề · phản hồi tức thì'),node('p','Reading: chọn đáp án để biết đúng/sai ngay. Writing: luyện gõ từ và đối chiếu bài mẫu.','muted'));
 const grid=node('div',null,'grid');for(const [k,t] of [['R','Reading'],['W','Writing'],['L','Listening']]){const groups=bank.filter(g=>g.part.startsWith(k));const tile=button('',()=>go(k+'1'),'tile');tile.append(node('strong',t),node('div',groups.reduce((a,g)=>a+g.qs.length,0)+' mục · '+groups.length+' nhóm'));grid.append(tile)}app.append(grid);
 const p=node('div',null,'panel');p.append(node('h2','Ngân hàng đề riêng'),node('p',bank===starter?'Hiện đang dùng dữ liệu mẫu. Nhập gói JSON ba tài liệu để có ảnh đề và các bài mẫu đầy đủ hơn.':'Đã nhập ngân hàng học tập cục bộ.'),node('p','Câu thiếu đáp án hoặc có mâu thuẫn sẽ không chấm. Listening thiếu audio chỉ là ôn ghi nhớ; bài Writing đạt khi độ khớp trên 80%, không phải điểm ngữ pháp.','small'));app.append(p)
}
function showScans(g,container,q){
 if(g.text)container.append(node('pre',g.text));
 const scans=q&&Array.isArray(q.scanIndexes)?q.scanIndexes.map(i=>g.scans?.[i]).filter(Boolean):(g.scans||[]);
 for(const s of scans){const image=node('img',null,'scan');image.src=s.image;image.alt='Đề gốc · '+(s.page||'');image.tabIndex=0;const open=()=>{$('#zoomimage').src=s.image;$('#zoom').showModal()};image.onclick=open;image.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};container.append(image)}
 if(!g.text&&!scans.length&&!q)container.append(node('p','Không có ngữ liệu gốc đi kèm. Xem câu hỏi bên cạnh; dữ liệu rút gọn dùng để ôn ghi nhớ.','muted'));
}
function audio(g,container){
 if(!g.audio&&!g.part.startsWith('L'))return;
 const box=node('div',null,'panel');box.append(node('p','Chưa có audio gốc kèm ngân hàng. Chọn tệp nghe đúng bài nếu b có. Điểm hiện tại là ôn đáp án tham khảo.','muted'));
 const input=node('input');input.type='file';input.accept='audio/*';const player=node('audio');player.controls=true;if(audioUrl)player.src=audioUrl;
 input.onchange=()=>{if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl=input.files[0]?URL.createObjectURL(input.files[0]):'';if(audioUrl)player.src=audioUrl;else player.removeAttribute('src')};box.append(input,player);container.append(box)
}
function renderQuiz(g,box){
 const layout=node('div',null,'layout'), source=node('section',null,'panel'), sheet=node('section',null,'panel sheet');
 showScans(g,source);layout.append(source,sheet);box.append(layout);sheet.append(node('h2','Phiếu trả lời'));
 const summary=node('div',null,'small'),progress=node('div',null,'progress'),bar=node('i');progress.append(bar);sheet.append(summary,progress);
 const items=g.qs.filter(q=>!wrongOnly||state.mistakes[key(g,q)]);function refresh(){const attempted=items.filter(q=>value(g,q).trim()).length,graded=items.filter(q=>!q.conflict&&q.a!=null),good=graded.filter(q=>gradeFill(value(g,q),q,g.maxWords)==='correct').length;summary.textContent=attempted+'/'+items.length+' đã nhập · '+good+'/'+graded.length+' đúng theo đáp án';bar.style.width=(items.length?attempted/items.length*100:0)+'%'}
 if(!items.length)sheet.append(node('p','Không có câu sai cần ôn hoặc không có phiếu trả lời.','muted'));
 for(const q of items){
  const row=node('div',null,'question');row.append(node('strong','Câu '+q.n));if(q.prompt)row.append(node('pre',q.prompt));const feedback=node('div',null,'result');feedback.setAttribute('aria-live','polite');
  function setFeedback(status,showAnswer){feedback.className='result '+(status==='correct'?'goodtext':status==='wrong'?'badtext':'muted');feedback.textContent=status==='correct'?'✓ Chính xác':status==='wrong'?'✗ Chưa đúng'+(showAnswer?' · Đáp án: '+q.a:''):status==='unknown'?'Chưa xác minh đáp án; không tính điểm.':(!q.conflict&&q.a!=null?'':'Chưa xác minh đáp án; không tính điểm.');}
  if(['choice','matching'].includes(g.kind)){
   const buttons=node('div',null,q.options?'':'letters'), pairs=[];
   for(const letter of letters(g,q)){const b=button(letter+(q.options?'. '+q.options[letter.charCodeAt(0)-65]:''),()=>{remember(g,q,letter,gradeFill(letter,q));paint();refresh()},q.options?'choice-text':'letter');pairs.push([letter,b]);buttons.append(b)}
   function paint(){const v=value(g,q), status=gradeFill(v,q);for(const [l,b] of pairs){b.classList.toggle('active',v===l);b.classList.toggle('good',!!v&&q.a!=null&&!q.conflict&&l===q.a);b.classList.toggle('bad',status==='wrong'&&v===l);b.setAttribute('aria-pressed',String(v===l))}setFeedback(status,true)}paint();row.append(buttons,feedback)
  }else if(g.kind==='fill'||g.kind==='recall'){
   const input=node('input',null,'fill');input.type='text';input.autocomplete='off';input.spellcheck=false;input.placeholder=g.maxWords?'Tối đa '+g.maxWords+' từ':'Nhập đáp án';input.setAttribute('aria-label','Câu '+q.n);input.value=value(g,q);
   function paint(){const status=gradeFill(input.value,q,g.maxWords);input.classList.toggle('good',status==='correct');input.classList.toggle('bad',status==='wrong');setFeedback(status,false);return status}
   input.oninput=()=>{const status=paint();state.answers[key(g,q)]=input.value;save();refresh();if(status==='correct')remember(g,q,input.value,status)};input.onblur=()=>remember(g,q,input.value,gradeFill(input.value,q,g.maxWords));input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}};
   row.append(input,feedback,button('Xem đáp án',()=>{feedback.textContent=q.conflict||q.a==null?'Chưa xác minh':('Đáp án: '+[q.a,...(q.alts||[])].join(' / '))}));paint()
  }else row.append(node('p','Chỉ xem tài liệu; chưa có dữ liệu chấm.','muted'));
  sheet.append(row);
 }refresh();
 sheet.append(button('Làm lại nhóm',()=>{if(confirm('Xóa câu trả lời của nhóm này?')){for(const q of g.qs)delete state.answers[key(g,q)];save();render()}}));
}
function renderEssay(g,box){
 const q=g.qs[0];if(!q){box.append(node('p','Chưa có đề.'));return;}
 const layout=node('div',null,'layout'),left=node('section',null,'panel'),right=node('section',null,'panel');
 showScans(g,left,q);if(q.prompt)left.append(node('pre',q.prompt));layout.append(left,right);box.append(layout);
 right.append(node('h2','Bài viết của b'),node('p','Đối chiếu từng từ với bài mẫu; tên riêng được đánh dấu trong mẫu không tính lỗi. Không phải chấm ngữ pháp.','small'));
 const input=node('textarea');input.placeholder='Write your answer here…';input.value=value(g,q);input.spellcheck=false;const count=node('div',null,'muted'),score=node('div',null,'score'),explain=node('p',null,'small'),model=node('div',null,'model');model.hidden=true;const diff=node('div');const actions=node('div',null,'row');
 function draw(tokens){const d=node('div',null,'diff');for(const t of tokens){d.append(node('span',t.text,t.kind==='name'?'name':t.kind==='wrong'?'badtext':'goodtext'),document.createTextNode(' '))}return d}
 let latest=null;
 function calc(){count.textContent=wordTokens(input.value).length+' từ · '+(g.part==='W2'?'35–45 từ':'khoảng 100 từ');if(!q.model){score.className='score';score.textContent='Chưa có bài mẫu';return}
  latest=gradeEssay(input.value,q.model,q.names||[]);if(latest.tooLong){score.textContent='Vượt giới hạn 600 từ';score.className='score bad';return}
  const has=!!input.value.trim();score.textContent=has?latest.score.toFixed(2)+'% · '+(latest.pass?'ĐẠT':'CHƯA ĐẠT'):'Chưa viết bài';score.className='score '+(has?(latest.pass?'good':'bad'):'');explain.textContent='Trên 80%: xanh; từ 80% trở xuống: đỏ. Từ thừa, thiếu, sai đều ảnh hưởng tỷ lệ. Tên bỏ qua: '+(q.names||[]).join(', ');
  if(!diff.hidden&&has){diff.replaceChildren(node('h3','Bài b viết'),draw(latest.actual),node('h3','Bài mẫu tương ứng'),draw(latest.expected));}
 }
 input.oninput=()=>{state.answers[key(g,q)]=input.value;save();calc()};input.onblur=()=>{if(input.value.trim()&&latest&&!latest.tooLong)remember(g,q,input.value,latest.pass?'correct':'wrong')};
 actions.append(button('Đối chiếu từng từ',()=>{diff.hidden=false;calc();if(latest&&!latest.tooLong&&input.value.trim())remember(g,q,input.value,latest.pass?'correct':'wrong')}),button('Hiện / ẩn bài mẫu',()=>{model.hidden=!model.hidden}),button('Làm lại',()=>{if(confirm('Xóa bài viết này?')){delete state.answers[key(g,q)];save();render()}}));
 model.textContent=q.model||'Chưa có bài mẫu.';diff.hidden=true;right.append(input,count,score,explain,actions,model,diff);calc()
}
function render(){
 renderNav();if(part==='home'){renderHome();return}
 app.replaceChildren(node('div',part[0]==='R'?'READING':part[0]==='W'?'WRITING':'LISTENING','eyebrow'),node('h1',part+' · '+labels[part]));
 const groups=bank.filter(g=>g.part===part&&(!wrongOnly||g.qs.some(q=>state.mistakes[key(g,q)])));
 if(!groups.length){app.append(node('p','Chưa có nhóm phù hợp. Hãy nhập ngân hàng hoặc chọn Part khác.','muted'));return}
 let g=groups.find(x=>x.id===groupId)||groups[0];groupId=g.id;
 const sel=node('select');sel.setAttribute('aria-label','Chọn bài');for(const x of groups){const o=node('option',x.title+' · '+x.qs.length+' mục');o.value=x.id;o.selected=x.id===g.id;sel.append(o)}sel.onchange=()=>{if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=''}groupId=sel.value;render()};app.append(sel,node('p',g.source||'Nguồn chưa ghi','small'));if(g.note)app.append(node('div',g.note,'notice'));
 audio(g,app);if(g.kind==='essay')renderEssay(g,app);else renderQuiz(g,app)
}
$('#home').onclick=()=>go('home');$('#mistakes').onclick=()=>{const g=bank.find(x=>x.qs.some(q=>state.mistakes[key(x,q)]));if(!g){notify('Chưa có câu sai đã lưu.');return}go(g.part);wrongOnly=true;groupId=g.id;render();notify('Đang ôn câu sai trong '+part+'. Chọn Part khác để trở về luyện bình thường.')};
$('#closezoom').onclick=()=>$('#zoom').close();
$('#bankfile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>100*1024*1024)throw Error('Tệp tối đa 100 MB.');const groups=validate(JSON.parse(await f.text()));bank=groups;try{await storeBank(groups);notify('Đã nhập và lưu ngân hàng cục bộ.');}catch{notify('Đã nhập nhưng không lưu được ngân hàng trên trình duyệt. Hãy nhập lại ở lần mở sau.');}go('home');bankStatus();}catch(err){notify('Không nhập được: '+err.message)}finally{e.target.value=''}};
function bankStatus(){$('#bankstatus').textContent=(bank===starter?'Ngân hàng mẫu':'Ngân hàng đã nhập')+' · '+bank.length+' nhóm · '+bank.reduce((a,g)=>a+g.qs.length,0)+' mục'}
(async()=>{try{const saved=await loadBank();if(saved)bank=validate(saved)}catch{}bankStatus();render()})();
