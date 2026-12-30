// Clubs, players and keepers. Every name and sponsor is invented.
import { rng } from './gait.js';
const NUM=[1,2,4,5,3,6,8,10,7,9,11], BOOT=[[1,1,1],[.25,.25,.27],[1,.35,.2],[1,1,1],[.95,1,.3],[1,1,1],[.3,.55,1],[1,1,1],[.2,.2,.22],[1,.5,.65],[1,1,1]], SC=[1.03,1,1.02,1.03,.99,1,.985,.98,.985,1.01,.98];
const club=(id,name,gk,ink,edge,c,lv,names,heads)=>{ const r=rng(id.length*977+names.length*31+lv*7); return{id,name,kit:id,gk,ink,edge,c,lv,players:names.split(' ').map((n,i)=>{ const foot=r()<.24?-1:1,fav=r(); // where each player likes to put penalties, as weights left/middle/right seen from the spot
  const w=fav<.46?[.58,.12,.30]:fav<.82?[.28,.12,.60]:[.34,.34,.32]; return{name:n,num:NUM[i],head:heads[i],scale:SC[i],boot:BOOT[(i*3+names.length)%11],foot,w:foot<0?[w[2],w[1],w[0]]:w,high:.2+r()*.45,pow:.42+r()*.28,honest:.62+r()*.25}; })}; };
export const CLUBS=[
 club('falcons','الصقور','gk2','#ffffff',null,'#0c7a3c',3,'وليد راكان ثامر كمارا بدر نواف يزيد سالم هتان ماجد زياد',[4,1,7,3,9,2,10,11,5,8,0]),
 club('storm','العاصفة','gk1','#ffffff',null,'#1440b4',4,'جاسم طلال أوكور مشعل فهيد عناد ريان لوكا تركي دياكو باسل',[12,2,6,9,1,8,5,11,7,3,10]),
 club('palms','النخيل','gk1','#14234e',null,'#f2c40f',1,'حمود عايض سعد جابر مرزوق فلاح غانم عمر شاهين يوسف أنس',[8,9,4,1,7,12,2,10,5,11,3]),
 club('lions','الأسود','gk1','#ffffff','#141414','#c0121f',4,'نايف مامو صقر بندر رائد كوستا حسام إياد سيف عبود نوح',[7,3,5,9,4,11,1,2,8,6,10]),
 club('knights','الفرسان','gk2','#15171b',null,'#f1f2f3',2,'عادل حاتم منصور إيفان داود قاسم رامي كريم أمير لؤي زين',[10,5,1,11,12,8,4,9,2,7,0]),
 club('waves','الموج','gk2','#0c2340',null,'#62b5e8',2,'خليفة سلطان عيسى راشد مبارك نادر حارث عمار بلال جواد سامي',[9,4,12,2,10,1,7,5,3,8,11]),
 club('castle','القلعة','gk1','#d9ae4a',null,'#6d0f2a',3,'ضاري مساعد فرج تيو سلمان عقاب هادي ناجي وائل بوبا كنان',[2,8,3,11,5,7,9,4,1,6,12]),
 club('volcano','البركان','gk2','#111111',null,'#ee6410',5,'مهند حازم أداما شادي جلال رعد عصام ميرو أكرم زاهر تيم',[1,12,6,10,9,4,2,11,8,5,0]),
];
export const byId=Object.fromEntries(CLUBS.map(c=>[c.id,c]));
export const LEDS=[['قهوة الديرة','#2b120a','#ffd9a8'],['طيران الأفق','#0a2450','#ffffff'],['11 متر','#0b1410','#ff6a45'],['تمور الواحة','#0b3a20','#f3e6b5'],['اتصالات نجم','#1a1030','#c9b6ff'],['11 متر','#0b1410','#ffffff']];
// order in which a team sends its takers: attackers first
export const ORDER=[7,9,8,10,6,5,4,3,2,1,0];
// the one who never forgets: the keeper of the endless challenge
export const SAHER={name:'ساهر',num:1,kit:'gk1',head:9,boot:[1,1,1]};
