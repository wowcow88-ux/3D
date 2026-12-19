import {materials,printPrice} from './quote-tariff.mjs?v=quote-calc-v1';

const money=amount=>'NT$'+new Intl.NumberFormat('zh-TW').format(amount);
export function estimateRows(grams){
 return Object.entries(materials).map(([name,tariff])=>({
  name,rate:'NT$'+tariff.rate.toFixed(2),minimum:money(tariff.minimum),
  amount:printPrice(tariff,grams)
 }));
}
export function initQuoteCalculator(doc){
 const dialog=doc.getElementById('studioQuoteCalc');
 if(!dialog)return;
 const grams=dialog.querySelector('#studioQuoteWeight');
 const body=dialog.querySelector('tbody');
 const status=dialog.querySelector('#studioQuoteStatus');
 const update=()=>{
  const val=grams.value, rows=estimateRows(val);
  body.replaceChildren(...rows.map(r=>{
   const tr=doc.createElement('tr');
   const label=doc.createElement('th');label.scope='row';label.textContent=r.name;tr.append(label);
   for(const [i,text] of [r.rate,r.minimum,r.amount===null?'—':money(r.amount)].entries()){
    const cell=doc.createElement('td');cell.textContent=text;
    if(i===2&&r.amount!==null)cell.className='quote-estimate-cell';
    tr.append(cell);
   }
   return tr;
  }));
  const invalid=grams.validity.badInput||(!!val&&rows.every(r=>r.amount===null));
  grams.setAttribute('aria-invalid',String(invalid));
  status.textContent=invalid?'請輸入有效重量，最多兩位小數。':
    val?'以下是 '+val+' g 的估價，未含運費。':'輸入整批重量後，下表會立刻顯示四種材質的估價。';
 };
 grams.addEventListener('input',update);
 update();
}
if(typeof document!=='undefined')initQuoteCalculator(document);
