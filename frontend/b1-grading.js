// English B1: offline recall grading, not a grammar or CEFR score.
export const normalize = value => String(value ?? '').normalize('NFKC').replace(/[’‘]/g,"'").trim().toLowerCase().replace(/\s+/g,' ');
export function wordTokens(value) {
  return String(value ?? '').normalize('NFKC').replace(/[’‘]/g,"'").match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu) || [];
}
export function gradeFill(value, question, maxWords) {
  if (!String(value ?? '').trim()) return 'empty';
  if (question.conflict || question.a == null) return 'unknown';
  if (maxWords && wordTokens(value).length > maxWords) return 'wrong';
  return [question.a, ...(question.alts || [])].some(a => normalize(a) === normalize(value)) ? 'correct' : 'wrong';
}
// Only explicitly tagged proper names in the reference can be ignored. Never
// remove every capitalized word: "I", sentence starts, and days are not names.
function referenceTokens(model, names) {
  const words=wordTokens(model), keys=(names || []).map(wordTokens).filter(x=>x.length).sort((a,b)=>b.length-a.length), out=[];
  for(let i=0;i<words.length;){
    const name=keys.find(n=>n.every((w,j)=>normalize(w)===normalize(words[i+j])));
    if(name){out.push({text:words.slice(i,i+name.length).join(' '),name:true,size:name.length});i+=name.length;}
    else {out.push({text:words[i],name:false,size:1});i++;}
  }
  return out;
}
export function gradeEssay(value, model, names=[]) {
  // Bounded inputs prevent a huge pasted essay from freezing the browser.
  const raw=wordTokens(value), ref=referenceTokens(model,names);
  if(raw.length>600 || ref.length>600) return {tooLong:true, score:0, pass:false, actual:[], expected:[]};
  const m=ref.length,n=raw.length, dp=Array.from({length:m+1},()=>new Float64Array(n+1)), prev=Array.from({length:m+1},()=>Array(n+1));
  for(let j=1;j<=n;j++){dp[0][j]=j;prev[0][j]=['extra',1];}
  for(let i=1;i<=m;i++){
    const r=ref[i-1];
    for(let j=0;j<=n;j++){
      let cost=Infinity, action;
      const consider=(v,op,k)=>{if(v<cost){cost=v;action=[op,k];}};
      if(r.name){
        // Prefer consuming the original name's length on ties, but allow a
        // different name length (up to 4 tokens), or omission, at zero cost.
        const counts=[r.size,1,2,3,4,0].filter((v,k,a)=>a.indexOf(v)===k && v<=j);
        for(const k of counts)consider(dp[i-1][j-k],'name',k);
      } else {
        if(j){const same=normalize(r.text)===normalize(raw[j-1]);consider(dp[i-1][j-1]+(same?0:1),same?'same':'replace',1);}
        consider(dp[i-1][j]+1,'missing',0);
      }
      if(j)consider(dp[i][j-1]+1,'extra',1);
      dp[i][j]=cost;prev[i][j]=action;
    }
  }
  let i=m,j=n,ignored=0;const actual=[],expected=[];
  while(i||j){
    const [op,k]=prev[i][j];
    if(op==='extra'){actual.push({text:raw[j-1],kind:'wrong'});j--;continue;}
    const r=ref[i-1];
    if(op==='name'){if(k)actual.push({text:raw.slice(j-k,j).join(' '),kind:'name'});expected.push({text:r.text,kind:'name'});ignored+=k;}
    else if(op==='same'){actual.push({text:raw[j-1],kind:'correct'});expected.push({text:r.text,kind:'correct'});}
    else if(op==='replace'){actual.push({text:raw[j-1],kind:'wrong'});expected.push({text:r.text,kind:'correct'});}
    else {actual.push({text:'[thiếu từ]',kind:'wrong'});expected.push({text:r.text,kind:'correct'});}
    i--;j-=k;
  }
  const denominator=Math.max(ref.filter(t=>!t.name).length,n-ignored,1);
  const distance=dp[m][n], score=Math.max(0,100*(denominator-distance)/denominator);
  return {score,pass:raw.length>0 && ref.some(t=>!t.name) && (denominator-distance)*5>denominator*4,actual:actual.reverse(),expected:expected.reverse(),distance,denominator};
}
