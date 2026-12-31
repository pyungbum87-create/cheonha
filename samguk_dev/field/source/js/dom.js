export const $=id=>document.getElementById(id);
export const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
export const num=n=>n>=10000?`${Math.floor(n/10000)}만${n%10000>=1000?` ${Math.floor(n%10000/1000)}천`:''}`:n>=1000?`${Math.floor(n/1000)}천${n%1000>=100?` ${Math.floor(n%1000/100)}백`:''}`:`${n}`;
