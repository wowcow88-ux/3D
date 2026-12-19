// Unit rates are in New Taiwan dollars per gram. Minimums apply once per commission.
export const materials = {
  PLA: {rate:2, minimum:150, traits:'細節清楚、剛性高、色彩選擇豐富。', uses:'室內擺件、外觀模型'},
  PETG: {rate:2.2, minimum:150, traits:'韌性好、耐潮、適合日常實用零件。', uses:'收納配件、支架與卡扣'},
  ABS: {rate:3, minimum:250, traits:'耐熱、耐衝擊、適合機構零件。', uses:'室內機構外殼、治具'},
  ASA: {rate:3.2, minimum:250, traits:'耐日曬、耐候且耐熱。', uses:'戶外標牌、室外設備外殼'}
};
export const serviceLabels = {print:'自備模型代印', design:'代客設計'};
export const modelAccept='.stl,.3mf,.obj,.step,.stp';
export const isModelFile=name=>/\.(?:stl|3mf|obj|step|stp)$/i.test(name);
export function tariffFor(material) {
  if (!Object.hasOwn(materials,material)) return null;
  const {rate,minimum}=materials[material];
  return {rate,minimum};
}
function hundredthsOfGram(grams) {
  if(typeof grams!=='number'&&typeof grams!=='string')return null;
  const match=/^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(String(grams));
  if(!match)return null;
  const value=Number(match[1])*100+Number((match[2]||'').padEnd(2,'0'));
  return value>0?value:null;
}
export function printPrice(tariff,grams) {
  const weight=hundredthsOfGram(grams);
  if(weight===null || !tariff || !Number.isFinite(tariff.rate) || tariff.rate<=0 ||
     !Number.isSafeInteger(tariff.minimum) || tariff.minimum<1)return null;
  const milliDollars=weight*Math.round(tariff.rate*10);
  const amount=Math.max(tariff.minimum,Math.ceil(milliDollars/1000));
  return Number.isSafeInteger(amount) && amount<=999999 ? amount : null;
}
