import { useState, useEffect, useRef, useCallback } from "react";

// ─── LIQUID GLASS DESIGN TOKENS ───────────────────────────────────────────────
// Key insight from Apple's iOS 26 Liquid Glass:
// 1. Rich coloured background orbs (coral, blue, green) that glass surfaces refract
// 2. Specular highlight = inset 0 1px 0 rgba(255,255,255,0.90) on every surface
// 3. backdrop-filter: blur(24px) saturate(180%) — both blur AND colour boost
// 4. Very high opacity borders: rgba(255,255,255,0.80)
// 5. Soft multi-layer shadows (no hard edges)

const CORAL      = "#F08060";
const CORAL_DEEP = "#D96040";
const CORAL_GLOW = "rgba(240,128,96,0.32)";

const LIGHT = {
  bgBase:    "#ECEEF4",
  orb1:      "radial-gradient(ellipse 60% 50% at 12% 18%, rgba(240,128,96,0.25) 0%, transparent 68%)",
  orb2:      "radial-gradient(ellipse 55% 45% at 88% 78%, rgba(96,160,255,0.20) 0%, transparent 68%)",
  orb3:      "radial-gradient(ellipse 50% 40% at 55% 50%, rgba(80,200,160,0.13) 0%, transparent 68%)",
  // Glass surfaces — translucent white with strong specular
  glass:     "rgba(255,255,255,0.52)",
  glassMid:  "rgba(255,255,255,0.70)",
  glassHigh: "rgba(255,255,255,0.88)",
  // Specular = the "shine" on top edge of each glass element
  specular:  "inset 0 1px 0 rgba(255,255,255,0.90), inset 0 -1px 0 rgba(255,255,255,0.25)",
  border:    "rgba(255,255,255,0.80)",
  borderLow: "rgba(200,205,220,0.45)",
  // Shadows — diffuse, never harsh
  shadow:    "0 2px 16px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)",
  shadowMd:  "0 6px 28px rgba(0,0,0,0.09), 0 2px 6px rgba(0,0,0,0.05)",
  shadowLg:  "0 18px 56px rgba(0,0,0,0.11), 0 4px 12px rgba(0,0,0,0.06)",
  // Text
  text:      "#20202E",
  text2:     "#60607A",
  text3:     "#A0A0B8",
  // Accent coral
  accent:    CORAL,
  accentD:   CORAL_DEEP,
  accentBg:  "rgba(240,128,96,0.12)",
  accentGlow: CORAL_GLOW,
  // Semantic
  green:     "#3DBE8A",
  greenBg:   "rgba(61,190,138,0.12)",
  blue:      "#4E9EF0",
  blueBg:    "rgba(78,158,240,0.12)",
  red:       "#F05858",
  redBg:     "rgba(240,88,88,0.10)",
  // Inputs — slightly opaque glass
  inputBg:   "rgba(255,255,255,0.55)",
  inputBorder:"rgba(255,255,255,0.75)",
  inputShadow:"inset 0 1px 0 rgba(255,255,255,0.80), inset 0 2px 4px rgba(0,0,0,0.04)",
  navBg:     "rgba(236,238,244,0.82)",
  dark: false,
};

const DARK = {
  bgBase:    "#0E0E18",
  orb1:      "radial-gradient(ellipse 60% 50% at 12% 18%, rgba(240,96,64,0.22) 0%, transparent 68%)",
  orb2:      "radial-gradient(ellipse 55% 45% at 88% 78%, rgba(64,120,220,0.20) 0%, transparent 68%)",
  orb3:      "radial-gradient(ellipse 50% 40% at 55% 50%, rgba(40,160,120,0.12) 0%, transparent 68%)",
  glass:     "rgba(255,255,255,0.07)",
  glassMid:  "rgba(255,255,255,0.11)",
  glassHigh: "rgba(255,255,255,0.17)",
  specular:  "inset 0 1px 0 rgba(255,255,255,0.20), inset 0 -1px 0 rgba(255,255,255,0.05)",
  border:    "rgba(255,255,255,0.13)",
  borderLow: "rgba(255,255,255,0.06)",
  shadow:    "0 2px 16px rgba(0,0,0,0.38), 0 1px 3px rgba(0,0,0,0.28)",
  shadowMd:  "0 6px 28px rgba(0,0,0,0.48), 0 2px 6px rgba(0,0,0,0.30)",
  shadowLg:  "0 18px 56px rgba(0,0,0,0.58), 0 4px 12px rgba(0,0,0,0.35)",
  text:      "#EEF0F8",
  text2:     "#8080A0",
  text3:     "#4A4A68",
  accent:    CORAL,
  accentD:   CORAL_DEEP,
  accentBg:  "rgba(240,128,96,0.15)",
  accentGlow: CORAL_GLOW,
  green:     "#3DBE8A",
  greenBg:   "rgba(61,190,138,0.12)",
  blue:      "#5AA0F0",
  blueBg:    "rgba(90,160,240,0.12)",
  red:       "#F06060",
  redBg:     "rgba(240,96,96,0.10)",
  inputBg:   "rgba(255,255,255,0.06)",
  inputBorder:"rgba(255,255,255,0.13)",
  inputShadow:"inset 0 1px 0 rgba(255,255,255,0.12), inset 0 2px 4px rgba(0,0,0,0.15)",
  navBg:     "rgba(8,8,18,0.88)",
  dark: true,
};

// ─── UTILS ───────────────────────────────────────────────────────────────────
const todayStr  = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const offsetStr = (n) => { const d=new Date(); d.setDate(d.getDate()+n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const fmtDate   = (ds) => new Date(ds+"T00:00:00").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});
const fmtTimerS = (s)  => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
const fmtMoney  = (v)  => Number(v).toLocaleString("en-EU",{minimumFractionDigits:2,maximumFractionDigits:2});
const curMonthKey = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; };
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const GREET = {
  morning:  ["Rise and own the day.","One task at a time.","A fresh start awaits.","Let's make today count."],
  afternoon:["Keep the momentum.","Stay focused — finish strong.","You're in the middle of it.","Halfway there."],
  evening:  ["Wind down with intention.","Reflect on today's wins.","Rest is part of progress.","Almost done."],
};
const getGreet = () => {
  const h=new Date().getHours(), k=h<12?"morning":h<17?"afternoon":"evening";
  return {time:h<12?"Good morning":h<17?"Good afternoon":"Good evening", sub:GREET[k][new Date().getDay()%4]};
};
const genId = () => Math.random().toString(36).slice(2,10);
const SKEY = "lit_v11";
const loadData = () => { try{const r=localStorage.getItem(SKEY);return r?JSON.parse(r):null;}catch{return null;} };
const saveData = (d) => localStorage.setItem(SKEY,JSON.stringify(d));

// ─── TASK GROUPS ─────────────────────────────────────────────────────────────
const GROUPS = [
  {id:"none",    label:"No group", color:"#A0A0B8"},
  {id:"work",    label:"Work",     color:"#4E9EF0"},
  {id:"personal",label:"Personal", color:"#3DBE8A"},
  {id:"health",  label:"Health",   color:"#F0B840"},
  {id:"learning",label:"Learning", color:"#9060F0"},
  {id:"social",  label:"Social",   color:"#F05880"},
  {id:"finance", label:"Finance",  color:CORAL},
];
const gColor = (id) => GROUPS.find(g=>g.id===id)?.color||"#A0A0B8";
const gLabel = (id) => GROUPS.find(g=>g.id===id)?.label||"";

const BOARD_COLORS = [CORAL,"#4E9EF0","#3DBE8A","#F0B840","#F05880","#9060F0","#F07040","#40C0E0","#F040A0","#6080F0"];
const GOAL_ICONS   = ["✈️","🏠","🚗","💻","👶","💍","🎓","🌴","🏋️","🎸","📱","🐶","🛋️","🌍","⛵","🎯"];

// ─── MONTHLY RESET ────────────────────────────────────────────────────────────
const CAT_C = {housing:"#4E9EF0",bills:"#F0B840",savings:"#3DBE8A",planning:"#9060F0"};
const CAT_E = {housing:"🏠",bills:"💳",savings:"💰",planning:"📊"};
const CAT_L = {housing:"Housing",bills:"Bills & Subscriptions",savings:"Savings",planning:"Planning"};
const CATS  = ["housing","bills","savings","planning"];
const DEF_RESET = [
  {cat:"housing",label:"Pay rent / mortgage",amount:""},{cat:"housing",label:"Pay utilities",amount:""},
  {cat:"bills",label:"Review credit card bill",amount:""},{cat:"bills",label:"Check subscriptions",amount:""},
  {cat:"savings",label:"Transfer to savings",amount:""},{cat:"savings",label:"Review monthly budget",amount:""},
  {cat:"planning",label:"Set intention for next month",amount:""},{cat:"planning",label:"Review financial goals",amount:""},
];
const mkReset = () => DEF_RESET.map(r=>({id:genId(),...r,checked:false}));
const blank = () => ({tasks:[],inbox:[],streakData:{current:0,longest:0,lastDate:null,graceUsed:false},reflections:{},monthlyReset:{},savingsGoals:[],boards:[],focusSessions:0,onboarded:false,dark:false});

// ─── TASK HELPERS ─────────────────────────────────────────────────────────────
const getForDate=(tasks,ds)=>{
  const d=new Date(ds+"T00:00:00"),dow=d.getDay(),dom=d.getDate();
  return tasks.filter(t=>{
    if(t.date===ds)return true;
    if(!t.recurrence||t.recurrence==="none")return false;
    if(t.date>ds)return false;
    if(t.recurrence==="daily")return true;
    if(t.recurrence==="weekly")return new Date(t.date+"T00:00:00").getDay()===dow;
    if(t.recurrence==="monthly")return new Date(t.date+"T00:00:00").getDate()===dom;
    return false;
  }).map(t=>({...t,instanceKey:`${t.id}_${ds}`}));
};
const isDone    =(tasks,id,ds)=>(tasks.find(x=>x.id===id)?.completedDates||[]).includes(ds);
const isDayDone =(tasks,ds)=>{ const d=getForDate(tasks,ds); return d.length>0&&d.every(t=>isDone(tasks,t.id,ds)); };
const byTime    =(tasks)=>[...tasks].sort((a,b)=>{if(!a.time&&!b.time)return 0;if(!a.time)return 1;if(!b.time)return -1;return a.time.localeCompare(b.time);});
const calcStreak=(tasks,prev)=>{
  const td=todayStr(),yd=offsetStr(-1);
  const{current,longest,lastDate,graceUsed}=prev;
  const todayDone=isDayDone(tasks,td);
  if(todayDone&&lastDate!==td){const n=(lastDate===yd||lastDate===td)?current+1:(graceUsed&&lastDate===offsetStr(-2))?current+1:1;return{current:n,longest:Math.max(longest,n),lastDate:td,graceUsed:false};}
  if(!todayDone&&lastDate===offsetStr(-2)&&!graceUsed)return{...prev,graceUsed:true};
  if(!todayDone&&lastDate!==td&&lastDate!==yd&&!graceUsed)return{current:0,longest,lastDate,graceUsed:false};
  return prev;
};

// ─── ICONS ───────────────────────────────────────────────────────────────────
const P={
  check:   <polyline points="20 6 9 17 4 12"/>,
  plus:    <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>,
  trash:   <><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/></>,
  edit:    <><path d="M11 4H4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>,
  inbox:   <><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></>,
  timer:   <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>,
  home:    <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>,
  chart:   <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></>,
  flame:   <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>,
  x:       <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
  chevR:   <polyline points="9 18 15 12 9 6"/>,
  chevD:   <polyline points="6 9 12 15 18 9"/>,
  shield:  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>,
  moon:    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>,
  sun:     <><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></>,
  pause:   <><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></>,
  play:    <polygon points="5 3 19 12 5 21 5 3"/>,
  refresh: <><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></>,
  coffee:  <><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></>,
  send:    <><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></>,
  wallet:  <><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></>,
  star:    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>,
  clock:   <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>,
  note:    <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/></>,
  diamond: <path d="M12 2L2 9l10 13 10-13z"/>,
  arrowL:  <><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></>,
};
const Icon=({name,size=20,color="currentColor",style={}})=>(
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={style}>{P[name]}</svg>
);

// ─── GLASS UI PRIMITIVES ─────────────────────────────────────────────────────

// Background with orbs — wrap every screen in this
const Bg=({T,children})=>(
  <div style={{position:"relative",minHeight:"100vh"}}>
    <div style={{position:"fixed",inset:0,background:T.bgBase,zIndex:-3}}/>
    <div style={{position:"fixed",inset:0,background:T.orb1,zIndex:-2}}/>
    <div style={{position:"fixed",inset:0,background:T.orb2,zIndex:-2}}/>
    <div style={{position:"fixed",inset:0,background:T.orb3,zIndex:-2}}/>
    {children}
  </div>
);

// Main glass card
const GC=({children,style={},T,onClick})=>(
  <div onClick={onClick} style={{
    background:T.glass,
    backdropFilter:"blur(24px) saturate(180%)",
    WebkitBackdropFilter:"blur(24px) saturate(180%)",
    border:`1px solid ${T.border}`,
    borderRadius:22,
    boxShadow:`${T.shadow}, ${T.specular}`,
    ...style,
  }}>{children}</div>
);

// Stronger glass — modal sheets
const GCMid=({children,style={},T})=>(
  <div style={{
    background:T.glassMid,
    backdropFilter:"blur(40px) saturate(200%)",
    WebkitBackdropFilter:"blur(40px) saturate(200%)",
    border:`1px solid ${T.border}`,
    borderRadius:22,
    boxShadow:`${T.shadowMd}, ${T.specular}`,
    ...style,
  }}>{children}</div>
);

// Coral primary button
const PBtn=({children,onClick,T,color,style={}})=>{
  const c=color||T.accent, cd=color?color+"CC":T.accentD;
  return(
    <button onClick={onClick} style={{
      width:"100%",padding:"14px",borderRadius:16,
      background:`linear-gradient(160deg,${c}EE 0%,${c} 55%,${cd} 100%)`,
      color:"#fff",fontWeight:700,fontSize:15,border:"none",cursor:"pointer",
      boxShadow:`0 6px 22px ${c}44, inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.08)`,
      ...style,
    }}>{children}</button>
  );
};

// Ghost glass button
const SBtn=({children,onClick,T,style={}})=>(
  <button onClick={onClick} style={{
    width:"100%",padding:"14px",borderRadius:16,
    background:T.glassHigh,
    backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",
    border:`1px solid ${T.border}`,
    color:T.text2,fontWeight:600,fontSize:15,cursor:"pointer",
    boxShadow:`${T.shadow}, ${T.specular}`,
    ...style,
  }}>{children}</button>
);

// Small icon button
const IBtn=({children,onClick,T,style={}})=>(
  <button onClick={onClick} style={{
    background:T.glass,
    backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",
    border:`1px solid ${T.border}`,borderRadius:12,cursor:"pointer",
    display:"flex",alignItems:"center",justifyContent:"center",
    boxShadow:`${T.shadow}, ${T.specular}`,
    ...style,
  }}>{children}</button>
);

// Liquid pill / tab
const GPill=({children,active,onClick,color,T,style={}})=>{
  const c=color||T.accent;
  return(
    <button onClick={onClick} style={{
      background:active?`linear-gradient(135deg,${c}EE,${c}CC)`:`${T.glass}`,
      backdropFilter:active?"none":"blur(20px) saturate(160%)",
      WebkitBackdropFilter:active?"none":"blur(20px) saturate(160%)",
      border:active?"none":`1px solid ${T.border}`,
      borderRadius:99,color:active?"#fff":T.text2,fontWeight:active?700:500,fontSize:13,cursor:"pointer",
      transition:"all 0.22s",
      boxShadow:active?`0 4px 16px ${c}44, inset 0 1px 0 rgba(255,255,255,0.35)`:`${T.shadow}, ${T.specular}`,
      ...style,
    }}>{children}</button>
  );
};

// Liquid glass input style
const mkInp=(T)=>({
  width:"100%",padding:"12px 15px",borderRadius:13,
  border:`1px solid ${T.inputBorder}`,
  background:T.inputBg,
  backdropFilter:"blur(16px) saturate(140%)",WebkitBackdropFilter:"blur(16px) saturate(140%)",
  fontSize:15,fontFamily:"inherit",color:T.text,
  outline:"none",boxSizing:"border-box",marginBottom:12,
  boxShadow:T.inputShadow,
});

// Progress bar
const PBar=({pct,T,color})=>{
  const c=color||T.accent;
  return(
    <div style={{height:8,borderRadius:99,overflow:"hidden",background:T.inputBg,border:`1px solid ${T.inputBorder}`,boxShadow:T.inputShadow}}>
      <div style={{height:"100%",width:`${pct}%`,borderRadius:99,background:`linear-gradient(90deg,${c}F0,${c}CC)`,transition:"width 0.65s cubic-bezier(0.4,0,0.2,1)",boxShadow:`0 0 12px ${c}55, inset 0 1px 0 rgba(255,255,255,0.30)`}}/>
    </div>
  );
};

const SLbl=({children,T})=>(
  <div style={{fontSize:10,fontWeight:700,color:T.text3,letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:8}}>{children}</div>
);

const Toast=({msg,T})=>(
  <div style={{position:"fixed",bottom:100,left:"50%",transform:"translateX(-50%)",background:T.glassMid,backdropFilter:"blur(32px)",WebkitBackdropFilter:"blur(32px)",border:`1px solid ${T.border}`,color:T.text,padding:"10px 22px",borderRadius:99,fontSize:13,fontWeight:600,whiteSpace:"nowrap",boxShadow:`${T.shadowMd}, ${T.specular}`,zIndex:300,animation:"tIn 0.28s ease"}}>
    {msg}<style>{`@keyframes tIn{from{opacity:0;transform:translateX(-50%) translateY(10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}`}</style>
  </div>
);

// Liquid glass modal
const GModal=({children,onClose,title,T})=>(
  <div style={{position:"fixed",inset:0,background:T.dark?"rgba(0,0,0,0.52)":"rgba(130,135,160,0.30)",backdropFilter:"blur(18px)",WebkitBackdropFilter:"blur(18px)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:120}} onClick={onClose}>
    <div style={{background:T.glassMid,backdropFilter:"blur(48px) saturate(200%)",WebkitBackdropFilter:"blur(48px) saturate(200%)",borderTop:`1px solid ${T.border}`,borderLeft:`1px solid ${T.border}`,borderRight:`1px solid ${T.border}`,borderRadius:"28px 28px 0 0",padding:"24px 24px 48px",width:"100%",maxWidth:480,boxShadow:`${T.shadowLg}, inset 0 1px 0 rgba(255,255,255,0.65)`,maxHeight:"92vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
      <div style={{width:36,height:4,borderRadius:99,background:T.borderLow,margin:"0 auto 24px"}}/>
      {title&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
        <span style={{fontSize:17,fontWeight:800,color:T.text}}>{title}</span>
        <IBtn T={T} onClick={onClose} style={{width:32,height:32,borderRadius:10}}><Icon name="x" size={14} color={T.text2}/></IBtn>
      </div>}
      {children}
    </div>
  </div>
);

// ─── CHECKBOX ─────────────────────────────────────────────────────────────────
const Checkbox=({done,onToggle,T,color,square=false})=>{
  const[burst,setBurst]=useState(false);
  const c=color||T.accent;
  const handle=()=>{if(!done){setBurst(true);setTimeout(()=>setBurst(false),600);}onToggle();};
  return(
    <div onClick={handle} style={{position:"relative",flexShrink:0,cursor:"pointer"}}>
      <div style={{width:26,height:26,borderRadius:square?7:"50%",border:done?"none":`1.5px solid ${T.inputBorder}`,background:done?`linear-gradient(145deg,${c}F0,${c}CC)`:T.inputBg,backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.22s",transform:burst?"scale(1.18)":"scale(1)",boxShadow:done?`0 4px 14px ${c}55, inset 0 1px 0 rgba(255,255,255,0.40)`:T.inputShadow}}>
        {done&&<Icon name="check" size={14} color="#fff"/>}
      </div>
      {burst&&[0,1,2,3,4,5].map(i=><div key={i} style={{position:"absolute",top:"50%",left:"50%",width:4,height:4,borderRadius:"50%",background:c,transform:`translate(-50%,-50%) rotate(${i*60}deg) translateY(-18px)`,animation:"burst 0.5s ease-out forwards",opacity:0}}/>)}
      <style>{`@keyframes burst{0%{opacity:1;transform:translate(-50%,-50%) rotate(0deg) translateY(-8px)}100%{opacity:0;transform:translate(-50%,-50%) rotate(0deg) translateY(-26px)}}`}</style>
    </div>
  );
};

// ─── ONBOARDING ──────────────────────────────────────────────────────────────
const Onboarding=({onDone,T})=>{
  const[step,setStep]=useState(0);
  const steps=[
    {icon:"☀️",title:"What matters today?",    body:"Lit gives you one clear view of your day — no clutter, no chaos. Just what matters.",btn:"Let's go"},
    {icon:"✦", title:"Your life, fully planned.",body:"Tasks, Focus, Monthly Reset, and a Capsule for the life you're building.",btn:"Got it"},
    {icon:"◈", title:"Private by design.",       body:"Everything stays on your device. No account, no cloud, no tracking. Ever.",btn:"Start Lit"},
  ];
  const s=steps[step];
  return(
    <Bg T={T}>
      <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"40px 32px",textAlign:"center"}}>
        <div style={{display:"flex",gap:8,marginBottom:52}}>
          {steps.map((_,i)=><div key={i} style={{height:6,borderRadius:99,background:i===step?T.accent:T.borderLow,width:i===step?28:8,transition:"all 0.35s",boxShadow:i===step?`0 2px 10px ${T.accentGlow}`:"none"}}/>)}
        </div>
        <div style={{fontSize:72,marginBottom:28,lineHeight:1}}>{s.icon}</div>
        <h1 style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-0.5px",marginBottom:14,lineHeight:1.2}}>{s.title}</h1>
        <p style={{fontSize:16,color:T.text2,lineHeight:1.75,maxWidth:280,marginBottom:56}}>{s.body}</p>
        <PBtn T={T} onClick={()=>step<2?setStep(p=>p+1):onDone()} style={{maxWidth:320}}>{s.btn}</PBtn>
        {step<2&&<button onClick={onDone} style={{marginTop:16,background:"none",border:"none",color:T.text3,fontSize:13,cursor:"pointer"}}>Skip</button>}
      </div>
    </Bg>
  );
};

// ─── TASK MODAL ──────────────────────────────────────────────────────────────
const TaskModal=({initial,onSave,onClose,defaultDate,T})=>{
  const[text,setText]=useState(initial?.text||"");
  const[date,setDate]=useState(initial?.date||defaultDate||todayStr());
  const[rec,setRec]=useState(initial?.recurrence||"none");
  const[time,setTime]=useState(initial?.time||"");
  const[group,setGroup]=useState(initial?.group||"none");
  const[notes,setNotes]=useState(initial?.notes||"");
  const ref=useRef();useEffect(()=>{setTimeout(()=>ref.current?.focus(),80);},[]);
  const save=()=>{if(!text.trim())return;onSave({text:text.trim(),date,recurrence:rec,time,group,notes:notes.trim()});};
  const inp=mkInp(T); const gc=group!=="none"?gColor(group):T.accent;
  return(
    <GModal onClose={onClose} title={initial?"Edit task":"New task"} T={T}>
      <SLbl T={T}>TASK</SLbl>
      <input ref={ref} style={inp} placeholder="What needs to get done?" value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&save()}/>
      <div style={{display:"flex",gap:10}}>
        <div style={{flex:1}}><SLbl T={T}>DATE</SLbl><input style={inp} type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>
        <div style={{flex:1}}><SLbl T={T}>TIME</SLbl><input style={inp} type="time" value={time} onChange={e=>setTime(e.target.value)}/></div>
      </div>
      <SLbl T={T}>REPEAT</SLbl>
      <select style={{...inp,appearance:"none",marginBottom:14}} value={rec} onChange={e=>setRec(e.target.value)}>
        <option value="none">No repeat</option><option value="daily">Every day</option>
        <option value="weekly">Every week</option><option value="monthly">Every month</option>
      </select>
      <SLbl T={T}>GROUP</SLbl>
      <div style={{display:"flex",flexWrap:"wrap",gap:7,marginBottom:16}}>
        {GROUPS.map(g=>(
          <GPill key={g.id} T={T} active={group===g.id} color={g.color} onClick={()=>setGroup(g.id)} style={{padding:"6px 13px",display:"flex",alignItems:"center",gap:5}}>
            <div style={{width:7,height:7,borderRadius:"50%",background:group===g.id?"rgba(255,255,255,0.8)":g.color}}/>{g.label}
          </GPill>
        ))}
      </div>
      <SLbl T={T}>NOTES</SLbl>
      <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Details, context, links…" rows={3} style={{...inp,resize:"none",lineHeight:1.6,marginBottom:16}}/>
      <PBtn T={T} onClick={save} color={gc}>{initial?"Save changes":"Add task"}</PBtn>
      <SBtn T={T} onClick={onClose} style={{marginTop:8}}>Cancel</SBtn>
    </GModal>
  );
};

// ─── TASK CARD ───────────────────────────────────────────────────────────────
const TaskCard=({t,done,onToggle,onEdit,onDelete,T})=>{
  const[exp,setExp]=useState(false);
  const gc=gColor(t.group||"none");
  const hasExtras=(t.notes&&t.notes.trim())||t.time||(t.group&&t.group!=="none");
  return(
    <GC T={T} style={{marginBottom:10,overflow:"hidden",opacity:done?0.52:1,transition:"opacity 0.2s"}}>
      {t.group&&t.group!=="none"&&<div style={{height:3,background:`linear-gradient(90deg,${gc}CC,transparent)`,borderRadius:"22px 22px 0 0"}}/>}
      <div style={{padding:"13px 15px"}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <Checkbox done={done} onToggle={onToggle} T={T} color={t.group&&t.group!=="none"?gc:T.accent}/>
          <div style={{flex:1,minWidth:0}} onClick={()=>hasExtras&&setExp(e=>!e)}>
            <div style={{fontSize:15,fontWeight:500,color:done?T.text3:T.text,textDecoration:done?"line-through":"none",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.text}</div>
            <div style={{display:"flex",alignItems:"center",gap:8,marginTop:3,flexWrap:"wrap"}}>
              {t.time&&<span style={{display:"flex",alignItems:"center",gap:3,fontSize:11,color:T.text3}}><Icon name="clock" size={10} color={T.text3}/>{t.time}</span>}
              {t.group&&t.group!=="none"&&<span style={{fontSize:11,fontWeight:600,color:gc}}>{gLabel(t.group)}</span>}
              {t.recurrence&&t.recurrence!=="none"&&<span style={{fontSize:11,color:T.accent,fontWeight:600}}>↻ {t.recurrence}</span>}
              {t.notes&&t.notes.trim()&&<Icon name="note" size={10} color={T.text3}/>}
              {hasExtras&&<Icon name="chevD" size={11} color={T.text3} style={{transform:exp?"rotate(180deg)":"rotate(0deg)",transition:"transform 0.2s"}}/>}
            </div>
          </div>
          <div style={{display:"flex",gap:4}}>
            <IBtn T={T} onClick={onEdit} style={{width:30,height:30,borderRadius:9}}><Icon name="edit" size={13} color={T.text3}/></IBtn>
            <IBtn T={T} onClick={onDelete} style={{width:30,height:30,borderRadius:9}}><Icon name="trash" size={13} color={T.text3}/></IBtn>
          </div>
        </div>
        {exp&&t.notes&&t.notes.trim()&&(
          <div style={{marginTop:10,padding:"10px 13px",borderRadius:11,background:T.inputBg,border:`1px solid ${T.inputBorder}`,borderLeft:`2px solid ${gc}`,fontSize:13,color:T.text2,lineHeight:1.6}}>{t.notes}</div>
        )}
      </div>
    </GC>
  );
};

// ─── MORNING BRIEF ───────────────────────────────────────────────────────────
const MorningBrief=({tasks,inbox,streakData,onDismiss,T})=>{
  const td=todayStr(),todayTasks=getForDate(tasks,td),h=new Date().getHours(),isEv=h>=18;
  const q=["The secret of getting ahead is getting started.","Small steps every day.","Today's effort is tomorrow's result.","One thing at a time.","Rest is not a reward — it's a requirement.","Progress, not perfection."][new Date().getDay()%6];
  return(
    <div style={{position:"fixed",inset:0,background:T.dark?"rgba(0,0,0,0.55)":"rgba(120,125,155,0.30)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:200}}>
      <div style={{background:T.glassMid,backdropFilter:"blur(48px) saturate(200%)",WebkitBackdropFilter:"blur(48px) saturate(200%)",borderTop:`1px solid ${T.border}`,borderLeft:`1px solid ${T.border}`,borderRight:`1px solid ${T.border}`,borderRadius:"28px 28px 0 0",padding:"32px 28px 52px",width:"100%",maxWidth:480,boxShadow:`${T.shadowLg}, inset 0 1px 0 rgba(255,255,255,0.70)`}}>
        <div style={{width:36,height:4,borderRadius:99,background:T.borderLow,margin:"0 auto 28px"}}/>
        <div style={{fontSize:11,fontWeight:700,letterSpacing:"0.12em",color:T.accent,textTransform:"uppercase",marginBottom:10}}>{isEv?"Evening Wind-Down":"Morning Brief"}</div>
        <div style={{fontSize:22,fontWeight:800,color:T.text,marginBottom:8,lineHeight:1.3}}>{isEv?"How was your day?":todayTasks.length>0?`You have ${todayTasks.length} task${todayTasks.length>1?"s":""} today.`:"Your day is wide open."}</div>
        <div style={{fontSize:14,color:T.text2,marginBottom:24,fontStyle:"italic"}}>"{q}"</div>
        {streakData.current>0&&<GC T={T} style={{display:"flex",alignItems:"center",gap:10,padding:"12px 16px",marginBottom:20}}><Icon name="flame" size={18} color={T.accent}/><div><div style={{fontSize:14,fontWeight:700,color:T.text}}>{streakData.current} day streak</div><div style={{fontSize:12,color:T.text2}}>Keep it going.</div></div></GC>}
        {!isEv&&todayTasks.length>0&&<div style={{background:T.inputBg,backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",border:`1px solid ${T.inputBorder}`,borderRadius:14,padding:"4px 16px",marginBottom:20}}>{byTime(todayTasks).slice(0,3).map(t=><div key={t.instanceKey} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${T.borderLow}`}}><div style={{width:6,height:6,borderRadius:"50%",background:t.group&&t.group!=="none"?gColor(t.group):T.accent,flexShrink:0}}/><span style={{fontSize:14,color:T.text,fontWeight:500,flex:1}}>{t.text}</span>{t.time&&<span style={{fontSize:12,color:T.text3}}>{t.time}</span>}</div>)}{todayTasks.length>3&&<div style={{fontSize:12,color:T.text3,padding:"8px 0"}}>+{todayTasks.length-3} more</div>}</div>}
        <PBtn T={T} onClick={onDismiss}>{isEv?"Close":"Let's do this"}</PBtn>
      </div>
    </div>
  );
};

// ─── EVENING REFLECTION ──────────────────────────────────────────────────────
const EveningReflection=({tasks,onSave,onClose,T})=>{
  const[step,setStep]=useState(0);const[ans,setAns]=useState({win:"",hard:"",tomorrow:""});
  const td=todayStr(),dayT=getForDate(tasks,td),dn=dayT.filter(t=>isDone(tasks,t.id,td));
  const pct=dayT.length?Math.round((dn.length/dayT.length)*100):0;
  const Qs=[{k:"win",q:"What was your biggest win today?",ph:"Even small wins count..."},{k:"hard",q:"What was challenging?",ph:"Being honest helps you grow..."},{k:"tomorrow",q:"What's your #1 priority tomorrow?",ph:"Just one thing..."}];
  const cur=Qs[step];const inp=mkInp(T);
  return(
    <div style={{position:"fixed",inset:0,background:T.dark?"rgba(0,0,0,0.55)":"rgba(120,125,155,0.30)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:200}}>
      <div style={{background:T.glassMid,backdropFilter:"blur(48px) saturate(200%)",WebkitBackdropFilter:"blur(48px) saturate(200%)",borderTop:`1px solid ${T.border}`,borderLeft:`1px solid ${T.border}`,borderRight:`1px solid ${T.border}`,borderRadius:"28px 28px 0 0",padding:"28px 28px 52px",width:"100%",maxWidth:480,boxShadow:`${T.shadowLg}, inset 0 1px 0 rgba(255,255,255,0.70)`}}>
        <div style={{width:36,height:4,borderRadius:99,background:T.borderLow,margin:"0 auto 24px"}}/>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20}}>
          <div><div style={{fontSize:11,fontWeight:700,letterSpacing:"0.12em",color:T.accent,textTransform:"uppercase",marginBottom:6}}>Evening Reflection</div><div style={{fontSize:20,fontWeight:800,color:T.text}}>Day in review</div></div>
          <IBtn T={T} onClick={onClose} style={{width:32,height:32,borderRadius:10}}><Icon name="x" size={14} color={T.text2}/></IBtn>
        </div>
        <GC T={T} style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",marginBottom:24}}>
          <div style={{width:44,height:44,borderRadius:"50%",background:pct===100?T.accentBg:T.inputBg,border:`1.5px solid ${pct===100?T.accent:T.inputBorder}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><span style={{fontSize:14,fontWeight:900,color:pct===100?T.accent:T.text}}>{pct}%</span></div>
          <div><div style={{fontSize:14,fontWeight:700,color:T.text}}>{dn.length} of {dayT.length} tasks done</div><div style={{fontSize:12,color:T.text2}}>{pct===100?"Perfect day! ✨":pct>=50?"Solid effort.":"Progress is progress."}</div></div>
        </GC>
        <div style={{display:"flex",gap:6,marginBottom:20}}>{Qs.map((_,i)=><div key={i} style={{flex:1,height:4,borderRadius:99,background:i<=step?T.accent:T.borderLow,transition:"all 0.3s",boxShadow:i<=step?`0 2px 8px ${T.accentGlow}`:"none"}}/>)}</div>
        <div style={{fontSize:16,fontWeight:700,color:T.text,marginBottom:12}}>{cur.q}</div>
        <textarea value={ans[cur.k]} onChange={e=>setAns(a=>({...a,[cur.k]:e.target.value}))} placeholder={cur.ph} autoFocus style={{...inp,resize:"none",lineHeight:1.6,minHeight:88}}/>
        <PBtn T={T} onClick={()=>step<2?setStep(s=>s+1):onSave(ans)}>{step<2?"Next →":"Save reflection"}</PBtn>
      </div>
    </div>
  );
};

// ─── HOME SCREEN ─────────────────────────────────────────────────────────────
const HomeScreen=({tasks,onToggle,onAdd,onEdit,onDelete,selectedDate,setSelectedDate,streakData,T,showToast,inbox,onOpenReflection,resetPending})=>{
  const[modal,setModal]=useState(null);
  const[fg,setFg]=useState("all");
  const dayTasks=getForDate(tasks,selectedDate);
  const sorted=byTime(dayTasks);
  const filtered=fg==="all"?sorted:sorted.filter(t=>t.group===fg);
  const doneTasks=dayTasks.filter(t=>isDone(tasks,t.id,selectedDate));
  const pct=dayTasks.length?Math.round((doneTasks.length/dayTasks.length)*100):0;
  const isToday=selectedDate===todayStr();
  const{time,sub}=getGreet();
  const h=new Date().getHours();
  const todayGroups=[...new Set(dayTasks.map(t=>t.group||"none").filter(g=>g!=="none"))];
  const handleToggle=(id,ds)=>{const wasDone=isDone(tasks,id,ds);onToggle(id,ds);if(!wasDone&&doneTasks.length+1===dayTasks.length)showToast("✨ All done.");};
  const handleSave=(d)=>{modal==="new"?onAdd(d):onEdit(modal.id,d);setModal(null);};
  const motiv=()=>{if(pct===0&&dayTasks.length>0)return"Ready when you are.";if(pct>0&&pct<50)return"Good start.";if(pct>=50&&pct<100)return"More than halfway.";if(pct===100)return"Perfect day.";return"";};

  return(
    <>
      <div style={{padding:"56px 24px 20px"}}>
        <div style={{fontSize:11,fontWeight:700,color:T.accent,letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:6}}>{time}</div>
        <div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-0.5px",lineHeight:1.2}}>{isToday?"What matters today?":fmtDate(selectedDate)}</div>
        {isToday&&<div style={{fontSize:14,color:T.text2,marginTop:5}}>{sub}</div>}
      </div>

      {/* Date strip */}
      <div style={{paddingLeft:24,marginBottom:24}}>
        <div style={{display:"flex",gap:8,overflowX:"auto",paddingRight:24,scrollbarWidth:"none"}}>
          {[-2,-1,0,1,2,3,4].map(off=>{
            const ds=offsetStr(off),d=new Date(ds+"T00:00:00");
            const sel=ds===selectedDate,tod=ds===todayStr();
            const hasDot=getForDate(tasks,ds).some(t=>isDone(tasks,t.id,ds));
            return(
              <button key={ds} onClick={()=>setSelectedDate(ds)} style={{flexShrink:0,display:"flex",flexDirection:"column",alignItems:"center",gap:3,padding:"10px 15px",borderRadius:20,cursor:"pointer",border:"none",
                background:sel?`linear-gradient(160deg,${T.accent}F0,${T.accentD})`:T.glass,
                backdropFilter:sel?"none":"blur(24px) saturate(180%)",
                WebkitBackdropFilter:sel?"none":"blur(24px) saturate(180%)",
                boxShadow:sel?`0 6px 22px ${T.accentGlow}, inset 0 1px 0 rgba(255,255,255,0.35)`:tod?`0 0 0 1.5px ${T.accent}77, ${T.shadow}, ${T.specular}`:`${T.shadow}, ${T.specular}`,
                transition:"all 0.22s",position:"relative"}}>
                <span style={{fontSize:10,fontWeight:700,letterSpacing:"0.08em",textTransform:"uppercase",color:sel?"rgba(255,255,255,0.82)":tod?T.accent:T.text3}}>{d.toLocaleDateString("en-US",{weekday:"short"})}</span>
                <span style={{fontSize:19,fontWeight:800,color:sel?"#fff":T.text}}>{d.getDate()}</span>
                {hasDot&&!sel&&<div style={{width:5,height:5,borderRadius:"50%",background:T.accent,position:"absolute",bottom:6,boxShadow:`0 0 6px ${T.accentGlow}`}}/>}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{padding:"0 24px"}}>
        {/* Progress */}
        <GC T={T} style={{padding:"18px 20px",marginBottom:14}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
            <div><div style={{fontSize:13,fontWeight:600,color:T.text2}}>{doneTasks.length} of {dayTasks.length} tasks</div><div style={{fontSize:12,color:T.text3,marginTop:2}}>{motiv()}</div></div>
            <div style={{fontSize:30,fontWeight:900,color:T.accent,letterSpacing:"-1px"}}>{pct}%</div>
          </div>
          <PBar pct={pct} T={T}/>
          {streakData.current>0&&<div style={{display:"flex",alignItems:"center",gap:6,marginTop:10}}><Icon name="flame" size={13} color={T.accent}/><span style={{fontSize:12,color:T.text2}}><b style={{color:T.accent}}>{streakData.current}</b> day streak{streakData.graceUsed?" · grace":""}</span></div>}
        </GC>

        {inbox.length>0&&<GC T={T} style={{display:"flex",alignItems:"center",gap:10,padding:"11px 15px",marginBottom:10}}><Icon name="inbox" size={14} color={T.blue}/><span style={{fontSize:13,color:T.text2,flex:1}}><b style={{color:T.blue}}>{inbox.length}</b> item{inbox.length>1?"s":""} in Inbox</span><Icon name="chevR" size={13} color={T.text3}/></GC>}
        {isToday&&resetPending&&new Date().getDate()<=7&&<GC T={T} style={{display:"flex",alignItems:"center",gap:10,padding:"11px 15px",marginBottom:10}}><span style={{fontSize:18}}>💰</span><div style={{flex:1}}><div style={{fontSize:13,fontWeight:700,color:T.text}}>Monthly Reset ready</div><div style={{fontSize:12,color:T.text2}}>Take 2 min to close your month.</div></div></GC>}
        {isToday&&h>=17&&pct>0&&<button onClick={onOpenReflection} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"11px 15px",borderRadius:22,background:T.glass,backdropFilter:"blur(24px) saturate(180%)",WebkitBackdropFilter:"blur(24px) saturate(180%)",border:`1px solid ${T.border}`,cursor:"pointer",marginBottom:10,textAlign:"left",boxShadow:`${T.shadow}, ${T.specular}`}}><span style={{fontSize:18}}>🌙</span><div style={{flex:1}}><div style={{fontSize:13,fontWeight:700,color:T.text}}>Evening reflection</div><div style={{fontSize:12,color:T.text2}}>Take 2 minutes to review your day.</div></div><Icon name="chevR" size={13} color={T.accent}/></button>}

        {todayGroups.length>0&&<div style={{display:"flex",gap:6,overflowX:"auto",marginBottom:14,scrollbarWidth:"none"}}>
          <GPill T={T} active={fg==="all"} onClick={()=>setFg("all")} style={{padding:"6px 14px",flexShrink:0}}>All</GPill>
          {todayGroups.map(gid=>{const g=GROUPS.find(x=>x.id===gid);if(!g)return null;return(
            <GPill key={gid} T={T} active={fg===gid} color={g.color} onClick={()=>setFg(fg===gid?"all":gid)} style={{padding:"6px 13px",display:"flex",alignItems:"center",gap:5,flexShrink:0}}>
              <div style={{width:6,height:6,borderRadius:"50%",background:fg===gid?"rgba(255,255,255,0.8)":g.color}}/>{g.label}
            </GPill>
          );})}
        </div>}

        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <SLbl T={T}>Tasks</SLbl>
          {dayTasks.length>0&&<span style={{fontSize:11,color:T.text3}}>{filtered.length} shown</span>}
        </div>

        {filtered.length===0?(
          <div style={{textAlign:"center",padding:"52px 0"}}>
            <div style={{fontSize:40,marginBottom:12,opacity:0.3}}>📋</div>
            <div style={{fontSize:15,color:T.text2,fontWeight:500}}>{dayTasks.length===0?"Nothing here yet.":"No tasks in this group."}</div>
            <div style={{fontSize:13,color:T.text3,marginTop:4}}>{dayTasks.length===0?"Tap + to add a task.":"Try a different filter."}</div>
          </div>
        ):filtered.map(t=>(
          <TaskCard key={t.instanceKey} t={t} done={isDone(tasks,t.id,selectedDate)} onToggle={()=>handleToggle(t.id,selectedDate)} onEdit={()=>setModal(t)} onDelete={()=>{onDelete(t.id);showToast("Removed");}} T={T}/>
        ))}

        <GC T={T} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",marginTop:16,borderRadius:14}}>
          <Icon name="shield" size={13} color={T.text3}/><span style={{fontSize:12,color:T.text3}}>Your data stays on your device.</span>
        </GC>
      </div>

      <button onClick={()=>setModal("new")} style={{position:"fixed",bottom:96,right:"calc(50% - 240px + 24px)",width:54,height:54,borderRadius:"50%",background:`linear-gradient(160deg,${T.accent}F0,${T.accentD})`,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 8px 26px ${T.accentGlow}, inset 0 1px 0 rgba(255,255,255,0.35)`,zIndex:50}}>
        <Icon name="plus" size={24} color="#fff"/>
      </button>
      {modal&&<TaskModal initial={modal==="new"?null:modal} defaultDate={selectedDate} onSave={handleSave} onClose={()=>setModal(null)} T={T}/>}
    </>
  );
};

// ─── INBOX ───────────────────────────────────────────────────────────────────
const InboxScreen=({inbox,onSchedule,onDeleteInbox,onAddToInbox,T,showToast})=>{
  const[text,setText]=useState("");const[sched,setSched]=useState(null);
  const[schedDate,setSchedDate]=useState(todayStr());const[schedRec,setSchedRec]=useState("none");
  const ref=useRef();
  const add=()=>{if(!text.trim())return;onAddToInbox(text.trim());setText("");ref.current?.focus();showToast("Captured ✓");};
  const inp=mkInp(T);
  return(
    <div>
      <div style={{padding:"56px 24px 20px"}}><SLbl T={T}>Quick capture</SLbl><div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-0.5px"}}>Inbox</div><div style={{fontSize:14,color:T.text2,marginTop:4}}>Capture now. Schedule later.</div></div>
      <div style={{padding:"0 24px"}}>
        <div style={{display:"flex",gap:10,marginBottom:24}}>
          <input ref={ref} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&add()} placeholder="What's on your mind?" autoFocus style={{...inp,marginBottom:0,flex:1}}/>
          <button onClick={add} style={{width:50,height:50,borderRadius:15,flexShrink:0,background:`linear-gradient(160deg,${T.accent}F0,${T.accentD})`,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 6px 18px ${T.accentGlow}, inset 0 1px 0 rgba(255,255,255,0.35)`}}>
            <Icon name="send" size={18} color="#fff"/>
          </button>
        </div>
        {inbox.length===0?(<div style={{textAlign:"center",padding:"56px 0"}}><div style={{fontSize:40,marginBottom:12,opacity:0.3}}>📭</div><div style={{fontSize:15,color:T.text2,fontWeight:500}}>Inbox is empty.</div><div style={{fontSize:13,color:T.text3,marginTop:4}}>Type above to capture a thought.</div></div>
        ):inbox.map(item=>(
          <div key={item.id}>
            <GC T={T} style={{padding:"13px 15px",marginBottom:8,display:"flex",alignItems:"center",gap:12}}>
              <div style={{flex:1}}><div style={{fontSize:15,fontWeight:500,color:T.text}}>{item.text}</div><div style={{fontSize:11,color:T.text3,marginTop:2}}>{new Date(item.createdAt).toLocaleDateString("en-US",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}</div></div>
              <GPill T={T} active={sched?.id===item.id} onClick={()=>setSched(sched?.id===item.id?null:item)} style={{padding:"6px 12px",fontSize:12}}>Schedule</GPill>
              <IBtn T={T} onClick={()=>{onDeleteInbox(item.id);showToast("Removed");}} style={{width:30,height:30,borderRadius:9}}><Icon name="trash" size={13} color={T.red}/></IBtn>
            </GC>
            {sched?.id===item.id&&(
              <div style={{background:T.inputBg,backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",border:`1px solid ${T.inputBorder}`,borderRadius:18,padding:"16px",marginBottom:8,marginTop:-4}}>
                <div style={{display:"flex",gap:10,marginBottom:10}}>
                  <div style={{flex:1}}><SLbl T={T}>DATE</SLbl><input type="date" value={schedDate} onChange={e=>setSchedDate(e.target.value)} style={{...inp,marginBottom:0}}/></div>
                  <div style={{flex:1}}><SLbl T={T}>REPEAT</SLbl><select value={schedRec} onChange={e=>setSchedRec(e.target.value)} style={{...inp,appearance:"none",marginBottom:0}}><option value="none">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div>
                </div>
                <PBtn T={T} onClick={()=>{onSchedule(item.id,{text:item.text,date:schedDate,recurrence:schedRec});setSched(null);showToast("Scheduled ✓");}}>Add to {schedDate===todayStr()?"Today":new Date(schedDate+"T00:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}</PBtn>
              </div>
            )}
          </div>
        ))}
        <GC T={T} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",marginTop:16,borderRadius:14}}><Icon name="shield" size={13} color={T.text3}/><span style={{fontSize:12,color:T.text3}}>Your data stays on your device.</span></GC>
      </div>
    </div>
  );
};

// ─── FOCUS TIMER ─────────────────────────────────────────────────────────────
const FocusTimer=({T,onComplete})=>{
  const MODES=[{label:"Focus",minutes:25,color:T.accent,desc:"Deep work — no distractions."},{label:"Short break",minutes:5,color:T.green,desc:"Step away. Breathe."},{label:"Long break",minutes:15,color:T.blue,desc:"Recharge fully."}];
  const[mode,setMode]=useState(0);const[secs,setSecs]=useState(25*60);const[running,setRunning]=useState(false);const[sessions,setSessions]=useState(0);
  const interval=useRef(null);const cur=MODES[mode];const R=80,C=2*Math.PI*R;
  useEffect(()=>{setSecs(MODES[mode].minutes*60);setRunning(false);},[mode]);
  useEffect(()=>{if(running){interval.current=setInterval(()=>{setSecs(s=>{if(s<=1){clearInterval(interval.current);setRunning(false);if(mode===0){setSessions(n=>n+1);onComplete&&onComplete();}return 0;}return s-1;});},1000);}else clearInterval(interval.current);return()=>clearInterval(interval.current);},[running,mode]);
  const reset=()=>{setRunning(false);setSecs(MODES[mode].minutes*60);};
  return(
    <div style={{padding:"56px 24px 24px"}}>
      <SLbl T={T}>Focus Mode</SLbl>
      <div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-0.5px",marginBottom:28}}>Stay in the zone.</div>
      <div style={{display:"flex",gap:6,marginBottom:36,padding:5,background:T.inputBg,backdropFilter:"blur(16px) saturate(140%)",WebkitBackdropFilter:"blur(16px) saturate(140%)",border:`1px solid ${T.inputBorder}`,borderRadius:18,boxShadow:T.inputShadow}}>
        {MODES.map((m,i)=>(
          <button key={i} onClick={()=>setMode(i)} style={{flex:1,padding:"10px 4px",borderRadius:13,border:"none",cursor:"pointer",fontSize:12,fontWeight:mode===i?700:400,color:mode===i?"#fff":T.text2,background:mode===i?`linear-gradient(145deg,${m.color}F0,${m.color}CC)`:"transparent",boxShadow:mode===i?`0 4px 14px ${m.color}44, inset 0 1px 0 rgba(255,255,255,0.35)`:"none",transition:"all 0.22s"}}>{m.label}</button>
        ))}
      </div>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",marginBottom:36}}>
        <GC T={T} style={{width:200,height:200,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",position:"relative"}}>
          <svg width={200} height={200} style={{position:"absolute",inset:0,transform:"rotate(-90deg)"}}>
            <circle cx={100} cy={100} r={R} fill="none" stroke={T.inputBg} strokeWidth={10}/>
            <circle cx={100} cy={100} r={R} fill="none" stroke={cur.color} strokeWidth={10} strokeLinecap="round"
              strokeDasharray={`${(secs/(cur.minutes*60))*C} ${C}`}
              style={{transition:"stroke-dasharray 0.8s ease",filter:`drop-shadow(0 0 8px ${cur.color}88)`}}/>
          </svg>
          <div style={{textAlign:"center",position:"relative",zIndex:1}}>
            <div style={{fontSize:46,fontWeight:900,color:T.text,letterSpacing:"-2px",lineHeight:1}}>{fmtTimerS(secs)}</div>
            <div style={{fontSize:11,color:T.text3,marginTop:6,fontWeight:700,letterSpacing:"0.1em"}}>{cur.label.toUpperCase()}</div>
          </div>
        </GC>
        <div style={{fontSize:13,color:T.text2,marginTop:16}}>{cur.desc}</div>
      </div>
      <div style={{display:"flex",gap:12,justifyContent:"center",marginBottom:24}}>
        <IBtn T={T} onClick={reset} style={{width:52,height:52,borderRadius:"50%"}}><Icon name="refresh" size={18} color={T.text2}/></IBtn>
        <button onClick={()=>setRunning(r=>!r)} style={{width:72,height:72,borderRadius:"50%",background:`linear-gradient(160deg,${cur.color}F0,${cur.color}CC)`,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 8px 26px ${cur.color}55, inset 0 1px 0 rgba(255,255,255,0.35)`}}>
          <Icon name={running?"pause":"play"} size={28} color="#fff"/>
        </button>
        <IBtn T={T} onClick={()=>setMode(m=>(m+1)%3)} style={{width:52,height:52,borderRadius:"50%"}}><Icon name="coffee" size={18} color={T.text2}/></IBtn>
      </div>
      {sessions>0&&<GC T={T} style={{display:"flex",alignItems:"center",gap:10,padding:"12px 16px",marginBottom:16}}><Icon name="star" size={16} color={T.accent}/><div><div style={{fontSize:14,fontWeight:700,color:T.text}}>{sessions} session{sessions>1?"s":""} today</div><div style={{fontSize:12,color:T.text2}}>{sessions*25} min of deep work.</div></div></GC>}
      <GC T={T} style={{padding:"16px"}}><SLbl T={T}>How it works</SLbl>{[["🎯","25 min focus","Work on one task only"],["☕","5 min break","Step away from screens"],["🔁","After 4 sessions","Take a 15 min long break"]].map(([e,t,s])=><div key={t} style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:8}}><span style={{fontSize:14}}>{e}</span><div><span style={{fontSize:13,fontWeight:600,color:T.text}}>{t} — </span><span style={{fontSize:13,color:T.text2}}>{s}</span></div></div>)}</GC>
    </div>
  );
};

// ─── CAPSULE ─────────────────────────────────────────────────────────────────
const fileToB64=(file)=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});

const NewBoardModal=({onSave,onClose,T})=>{
  const[name,setName]=useState("");const[intention,setIntention]=useState("");const[color,setColor]=useState(BOARD_COLORS[0]);
  const[kwIn,setKwIn]=useState("");const[kws,setKws]=useState([]);
  const ref=useRef();useEffect(()=>{setTimeout(()=>ref.current?.focus(),80);},[]);
  const addKw=()=>{const k=kwIn.trim().replace(/^#/,"");if(!k||kws.includes(k))return;setKws(p=>[...p,k]);setKwIn("");};
  const save=()=>{if(!name.trim())return;onSave({name:name.trim(),intention:intention.trim(),color,keywords:kws,items:[]});};
  const inp=mkInp(T);
  return(
    <GModal onClose={onClose} title="New Capsule" T={T}>
      <SLbl T={T}>NAME</SLbl><input ref={ref} value={name} onChange={e=>setName(e.target.value)} placeholder="Life in Europe · Dream Home · 2026…" style={inp}/>
      <SLbl T={T}>INTENTION</SLbl><input value={intention} onChange={e=>setIntention(e.target.value)} placeholder="What does this capsule represent?" style={inp}/>
      <SLbl T={T}>COLOUR</SLbl>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>{BOARD_COLORS.map(c=><button key={c} onClick={()=>setColor(c)} style={{width:32,height:32,borderRadius:"50%",background:c,border:`3px solid ${c===color?"#fff":"transparent"}`,cursor:"pointer",flexShrink:0,boxShadow:c===color?`0 4px 12px ${c}88`:T.shadow}}/>)}</div>
      <SLbl T={T}>KEYWORDS</SLbl>
      <div style={{display:"flex",gap:8,marginBottom:8}}>
        <input value={kwIn} onChange={e=>setKwIn(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addKw()} placeholder="#freedom  #travel  #minimal…" style={{...inp,marginBottom:0,flex:1}}/>
        <button onClick={addKw} style={{padding:"0 16px",borderRadius:12,background:`linear-gradient(145deg,${color},${color}BB)`,color:"#fff",fontWeight:700,fontSize:14,border:"none",cursor:"pointer",boxShadow:`0 4px 12px ${color}44`}}>+</button>
      </div>
      {kws.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:14}}>{kws.map(k=><span key={k} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,fontWeight:600,background:`${color}18`,color,padding:"4px 10px",borderRadius:99,border:`1px solid ${color}33`}}>#{k}<button onClick={()=>setKws(p=>p.filter(x=>x!==k))} style={{background:"none",border:"none",cursor:"pointer",color,padding:0}}>×</button></span>)}</div>}
      <PBtn T={T} onClick={save} color={color}>Create Capsule</PBtn>
      <SBtn T={T} onClick={onClose} style={{marginTop:8}}>Cancel</SBtn>
    </GModal>
  );
};

const AddItemModal=({boardColor,onSave,onClose,T})=>{
  const[mode,setMode]=useState("upload");const[src,setSrc]=useState("");const[text,setText]=useState("");
  const[caption,setCaption]=useState("");const[tags,setTags]=useState([]);const[tagIn,setTagIn]=useState("");
  const[loading,setLoading]=useState(false);const fileRef=useRef();
  const addTag=()=>{const t=tagIn.trim().replace(/^#/,"");if(!t||tags.includes(t))return;setTags(p=>[...p,t]);setTagIn("");};
  const handleFile=async(e)=>{const file=e.target.files?.[0];if(!file)return;setLoading(true);try{const b64=await fileToB64(file);setSrc(b64);}catch{}setLoading(false);};
  const save=()=>{if(mode==="text"&&!text.trim())return;if(mode!=="text"&&!src.trim())return;onSave({type:mode==="text"?"text":"image",src:mode==="text"?"":src,text:mode==="text"?text.trim():"",caption:caption.trim(),tags,createdAt:new Date().toISOString()});};
  const inp=mkInp(T);
  return(
    <GModal onClose={onClose} title="Add to Capsule" T={T}>
      <div style={{display:"flex",gap:5,marginBottom:20,padding:5,background:T.inputBg,backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",border:`1px solid ${T.inputBorder}`,borderRadius:18,boxShadow:T.inputShadow}}>
        {[{k:"upload",label:"📁 Upload"},{k:"url",label:"🔗 URL"},{k:"text",label:"✏️ Word"}].map(t=>(
          <button key={t.k} onClick={()=>setMode(t.k)} style={{flex:1,padding:"9px 4px",borderRadius:13,border:"none",cursor:"pointer",fontSize:11,fontWeight:mode===t.k?700:400,color:mode===t.k?"#fff":T.text2,background:mode===t.k?`linear-gradient(145deg,${boardColor}F0,${boardColor}CC)`:"transparent",boxShadow:mode===t.k?`0 3px 10px ${boardColor}44, inset 0 1px 0 rgba(255,255,255,0.30)`:"none",transition:"all 0.22s"}}>{t.label}</button>
        ))}
      </div>
      {mode==="upload"&&(<>{<input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleFile}/>}
        {src?(<div style={{position:"relative",marginBottom:12}}><img src={src} alt="" style={{width:"100%",borderRadius:16,maxHeight:220,objectFit:"cover"}}/><IBtn T={T} onClick={()=>setSrc("")} style={{position:"absolute",top:8,right:8,width:26,height:26,borderRadius:"50%"}}><Icon name="x" size={11} color={T.text}/></IBtn></div>
        ):(<div onClick={()=>fileRef.current?.click()} style={{border:`1.5px dashed ${T.borderLow}`,borderRadius:16,padding:"40px 20px",textAlign:"center",cursor:"pointer",marginBottom:12,background:T.inputBg,backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)"}}>{loading?<div style={{fontSize:14,color:T.text2}}>Loading…</div>:<><div style={{fontSize:36,marginBottom:10,opacity:0.4}}>📁</div><div style={{fontSize:14,fontWeight:600,color:T.text2}}>Tap to choose an image</div><div style={{fontSize:12,color:T.text3,marginTop:4}}>Save from Pinterest or camera roll</div></>}</div>)}</>)}
      {mode==="url"&&(<><SLbl T={T}>IMAGE URL</SLbl><input value={src} onChange={e=>setSrc(e.target.value)} placeholder="https://images.unsplash.com/…" style={inp}/>{src&&src.startsWith("http")&&<div style={{marginBottom:8}}><img src={src} alt="" style={{width:"100%",borderRadius:14,maxHeight:180,objectFit:"cover"}} onError={e=>e.target.style.opacity="0.1"}/></div>}</>)}
      {mode==="text"&&(<><SLbl T={T}>WORD OR QUOTE</SLbl><textarea value={text} onChange={e=>setText(e.target.value)} autoFocus placeholder="Freedom. Abundance. Write your own rules." rows={3} style={{...inp,resize:"none",lineHeight:1.5}}/>{text&&<GC T={T} style={{padding:"16px",marginBottom:12,textAlign:"center"}}><span style={{fontSize:17,fontWeight:800,color:boardColor,lineHeight:1.4}}>{text}</span></GC>}</>)}
      <SLbl T={T}>CAPTION</SLbl><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="What does this mean to you?" style={inp}/>
      <SLbl T={T}>KEYWORDS</SLbl>
      <div style={{display:"flex",gap:8,marginBottom:8}}><input value={tagIn} onChange={e=>setTagIn(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTag()} placeholder="#adventure  #freedom…" style={{...inp,marginBottom:0,flex:1}}/><button onClick={addTag} style={{padding:"0 16px",borderRadius:12,background:`linear-gradient(145deg,${boardColor},${boardColor}BB)`,color:"#fff",fontWeight:700,fontSize:16,border:"none",cursor:"pointer"}}>+</button></div>
      {tags.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:14}}>{tags.map(t=><span key={t} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,fontWeight:600,background:`${boardColor}18`,color:boardColor,padding:"3px 10px",borderRadius:99,border:`1px solid ${boardColor}33`}}>#{t}<button onClick={()=>setTags(p=>p.filter(x=>x!==t))} style={{background:"none",border:"none",cursor:"pointer",color:boardColor,padding:0}}>×</button></span>)}</div>}
      <PBtn T={T} onClick={save} color={boardColor}>Add to Capsule</PBtn>
      <SBtn T={T} onClick={onClose} style={{marginTop:8}}>Cancel</SBtn>
    </GModal>
  );
};

const BoardView=({board,onUpdate,onBack,T,showToast})=>{
  const[showAdd,setShowAdd]=useState(false);const[viewItem,setViewItem]=useState(null);const[fkw,setFkw]=useState("");
  const allTags=[...new Set(board.items.flatMap(i=>i.tags||[]))];
  const filtered=fkw?board.items.filter(i=>(i.tags||[]).includes(fkw)||(i.caption||"").toLowerCase().includes(fkw.toLowerCase())||(i.text||"").toLowerCase().includes(fkw.toLowerCase())):board.items;
  const addItem=(data)=>{onUpdate({...board,items:[...board.items,{id:genId(),...data}]});setShowAdd(false);showToast("Added ✓");};
  const delItem=(id)=>{onUpdate({...board,items:board.items.filter(i=>i.id!==id)});if(viewItem?.id===id)setViewItem(null);showToast("Removed");};
  return(
    <div style={{minHeight:"100vh",paddingBottom:90}}>
      <div style={{padding:"56px 24px 16px"}}>
        <button onClick={onBack} style={{display:"flex",alignItems:"center",gap:6,background:"none",border:"none",cursor:"pointer",color:T.text2,fontSize:13,fontWeight:600,marginBottom:16,padding:0}}><Icon name="arrowL" size={15} color={T.text2}/>Back</button>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}><div style={{width:12,height:12,borderRadius:"50%",background:board.color,boxShadow:`0 0 10px ${board.color}88`}}/><div style={{fontSize:24,fontWeight:800,color:T.text}}>{board.name}</div></div>
        {board.intention&&<div style={{fontSize:14,color:T.text2,fontStyle:"italic",marginBottom:8}}>"{board.intention}"</div>}
        {board.keywords?.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:5}}>{board.keywords.map(k=><span key={k} style={{fontSize:11,fontWeight:600,background:`${board.color}14`,color:board.color,padding:"2px 8px",borderRadius:99,border:`1px solid ${board.color}33`}}>#{k}</span>)}</div>}
      </div>
      {allTags.length>0&&<div style={{paddingLeft:24,marginBottom:12}}><div style={{display:"flex",gap:6,overflowX:"auto",paddingRight:24,scrollbarWidth:"none"}}>
        <GPill T={T} active={!fkw} color={board.color} onClick={()=>setFkw("")} style={{padding:"5px 12px",fontSize:12,flexShrink:0}}>All</GPill>
        {allTags.map(t=><GPill key={t} T={T} active={fkw===t} color={board.color} onClick={()=>setFkw(fkw===t?"":t)} style={{padding:"5px 12px",fontSize:12,flexShrink:0}}>#{t}</GPill>)}
      </div></div>}
      <div style={{padding:"0 14px"}}>
        {filtered.length===0?(<div style={{textAlign:"center",padding:"64px 0"}}><div style={{fontSize:48,marginBottom:16,opacity:0.2}}>◎</div><div style={{fontSize:16,color:T.text2,fontWeight:600}}>Empty capsule.</div><div style={{fontSize:13,color:T.text3,marginTop:4}}>Tap + to add your first image or quote.</div></div>):(
          <div style={{columns:2,columnGap:12}}>
            {filtered.map(item=>(
              <div key={item.id} style={{breakInside:"avoid",marginBottom:12,cursor:"pointer"}} onClick={()=>setViewItem(item)}>
                <GC T={T} style={{overflow:"hidden",position:"relative"}}>
                  {item.type==="image"&&item.src&&<img src={item.src} alt="" style={{width:"100%",display:"block"}} loading="lazy"/>}
                  {item.type==="text"&&<div style={{background:`${board.color}14`,padding:"22px 14px",minHeight:100,display:"flex",alignItems:"center",justifyContent:"center",textAlign:"center"}}><span style={{fontSize:15,fontWeight:800,color:board.color,lineHeight:1.4}}>{item.text}</span></div>}
                  {(item.caption||(item.tags&&item.tags.length>0))&&<div style={{padding:"8px 12px"}}>{item.caption&&<div style={{fontSize:11,color:T.text2,lineHeight:1.4,marginBottom:3}}>{item.caption}</div>}{item.tags?.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:3}}>{item.tags.map(t=><span key={t} style={{fontSize:10,fontWeight:600,background:`${board.color}14`,color:board.color,padding:"1px 6px",borderRadius:99}}>#{t}</span>)}</div>}</div>}
                  <button onClick={e=>{e.stopPropagation();delItem(item.id);}} style={{position:"absolute",top:6,right:6,width:24,height:24,borderRadius:"50%",background:T.glassHigh,backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",border:`1px solid ${T.border}`,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Icon name="trash" size={10} color={T.text3}/></button>
                </GC>
              </div>
            ))}
          </div>
        )}
      </div>
      {viewItem&&(<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",backdropFilter:"blur(24px)",zIndex:250,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"20px"}} onClick={()=>setViewItem(null)}>
        <IBtn T={T} onClick={()=>setViewItem(null)} style={{position:"absolute",top:20,right:20,width:40,height:40,borderRadius:"50%"}}><Icon name="x" size={18} color={T.text}/></IBtn>
        <GCMid T={T} style={{maxWidth:400,width:"100%",borderRadius:24,overflow:"hidden",boxShadow:T.shadowLg}} onClick={e=>e.stopPropagation()}>
          {viewItem.type==="image"&&viewItem.src&&<img src={viewItem.src} alt="" style={{width:"100%",display:"block",maxHeight:420,objectFit:"cover"}}/>}
          {viewItem.type==="text"&&<div style={{background:`${board.color}14`,padding:"44px 24px",textAlign:"center"}}><span style={{fontSize:22,fontWeight:800,color:board.color,lineHeight:1.4}}>{viewItem.text}</span></div>}
          {(viewItem.caption||(viewItem.tags?.length>0))&&<div style={{padding:"16px"}}>{viewItem.caption&&<div style={{fontSize:14,color:T.text,lineHeight:1.5,marginBottom:10}}>{viewItem.caption}</div>}{viewItem.tags?.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:5}}>{viewItem.tags.map(t=><span key={t} style={{fontSize:12,fontWeight:600,background:`${board.color}14`,color:board.color,padding:"3px 10px",borderRadius:99,border:`1px solid ${board.color}33`}}>#{t}</span>)}</div>}</div>}
        </GCMid>
      </div>)}
      <button onClick={()=>setShowAdd(true)} style={{position:"fixed",bottom:96,right:"calc(50% - 240px + 24px)",width:54,height:54,borderRadius:"50%",background:`linear-gradient(160deg,${board.color}F0,${board.color}CC)`,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 8px 26px ${board.color}55, inset 0 1px 0 rgba(255,255,255,0.35)`,zIndex:50}}>
        <Icon name="plus" size={24} color="#fff"/>
      </button>
      {showAdd&&<AddItemModal boardColor={board.color} onSave={addItem} onClose={()=>setShowAdd(false)} T={T}/>}
    </div>
  );
};

const CapsuleScreen=({boards,onUpdateBoards,T,showToast})=>{
  const[showNew,setShowNew]=useState(false);const[openBoard,setOpenBoard]=useState(null);
  const create=(data)=>{onUpdateBoards([...boards,{id:genId(),...data,createdAt:new Date().toISOString()}]);setShowNew(false);showToast("Capsule created ✦");};
  const updBoard=(updated)=>onUpdateBoards(boards.map(b=>b.id===updated.id?updated:b));
  const delBoard=(id)=>{onUpdateBoards(boards.filter(b=>b.id!==id));showToast("Removed");};
  if(openBoard){const board=boards.find(b=>b.id===openBoard);if(!board){setOpenBoard(null);return null;}return<BoardView board={board} onUpdate={updBoard} onBack={()=>setOpenBoard(null)} T={T} showToast={showToast}/>;}
  return(
    <div>
      <div style={{padding:"56px 24px 20px"}}><SLbl T={T}>Visualise your future</SLbl><div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-0.5px"}}>Capsule</div><div style={{fontSize:14,color:T.text2,marginTop:4}}>Curate the life you're building.</div></div>
      <div style={{padding:"0 24px"}}>
        <button onClick={()=>setShowNew(true)} style={{width:"100%",padding:"15px",borderRadius:22,background:T.glass,backdropFilter:"blur(24px) saturate(180%)",WebkitBackdropFilter:"blur(24px) saturate(180%)",border:`1.5px dashed ${T.accent}55`,fontSize:14,fontWeight:700,color:T.accent,cursor:"pointer",marginBottom:24,display:"flex",alignItems:"center",justifyContent:"center",gap:8,boxShadow:`${T.shadow}, ${T.specular}`}}><Icon name="plus" size={17} color={T.accent}/>New Capsule</button>
        {boards.length===0?(<div style={{textAlign:"center",padding:"56px 0"}}><div style={{fontSize:56,marginBottom:16,opacity:0.2}}>◈</div><div style={{fontSize:16,color:T.text,fontWeight:600,marginBottom:6}}>No capsules yet.</div><div style={{fontSize:14,color:T.text2,maxWidth:260,margin:"0 auto",lineHeight:1.7}}>Create your first capsule and start collecting images, quotes, and keywords.</div></div>
        ):boards.map(board=>{
          const preview=board.items.slice(0,4);
          return(
            <GC key={board.id} T={T} style={{marginBottom:16,overflow:"hidden",cursor:"pointer"}} onClick={()=>setOpenBoard(board.id)}>
              <div style={{height:4,background:`linear-gradient(90deg,${board.color},${board.color}44)`}}/>
              <div style={{height:130,position:"relative",overflow:"hidden",background:`${board.color}08`}}>
                {preview.length===0&&<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:8}}><div style={{fontSize:28,opacity:0.2}}>◎</div><span style={{fontSize:12,color:T.text3}}>Empty capsule</span></div>}
                {preview.length>0&&<div style={{display:"grid",gridTemplateColumns:preview.length>=2?"1fr 1fr":"1fr",gap:2,height:"100%"}}>{preview.map(item=><div key={item.id} style={{overflow:"hidden"}}>{item.type==="image"&&item.src&&<img src={item.src} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>}{item.type==="text"&&<div style={{width:"100%",height:"100%",background:`${board.color}22`,display:"flex",alignItems:"center",justifyContent:"center",padding:"8px"}}><span style={{fontSize:12,fontWeight:700,color:board.color,textAlign:"center",lineHeight:1.3}}>{item.text}</span></div>}</div>)}</div>}
                <button onClick={e=>{e.stopPropagation();delBoard(board.id);}} style={{position:"absolute",top:8,right:8,background:T.glassHigh,backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",border:`1px solid ${T.border}`,cursor:"pointer",width:28,height:28,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center"}}><Icon name="trash" size={12} color={T.text3}/></button>
              </div>
              <div style={{padding:"14px 16px"}}><div style={{fontSize:16,fontWeight:800,color:T.text,marginBottom:3}}>{board.name}</div>{board.intention&&<div style={{fontSize:13,color:T.text2,fontStyle:"italic",marginBottom:8}}>"{board.intention}"</div>}<div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}><span style={{fontSize:11,color:T.text3}}>{board.items.length} item{board.items.length!==1?"s":""}</span>{board.keywords?.slice(0,3).map(k=><span key={k} style={{fontSize:10,fontWeight:600,background:`${board.color}14`,color:board.color,padding:"2px 7px",borderRadius:99}}>#{k}</span>)}</div></div>
            </GC>
          );
        })}
        <GC T={T} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",marginTop:8,borderRadius:14}}><Icon name="shield" size={13} color={T.text3}/><span style={{fontSize:12,color:T.text3}}>All images stored locally on your device.</span></GC>
      </div>
      {showNew&&<NewBoardModal onSave={create} onClose={()=>setShowNew(false)} T={T}/>}
    </div>
  );
};

// ─── MONTHLY RESET ────────────────────────────────────────────────────────────
const GoalModal=({initial,onSave,onClose,T})=>{
  const[name,setName]=useState(initial?.name||"");const[target,setTarget]=useState(initial?.target||"");
  const[saved,setSaved]=useState(initial?.saved||"");const[icon,setIcon]=useState(initial?.icon||"🎯");const[color,setColor]=useState(initial?.color||T.accent);
  const ref=useRef();useEffect(()=>{setTimeout(()=>ref.current?.focus(),80);},[]);
  const COLORS=[T.accent,T.green,T.blue,"#F05880","#F0B840","#9060F0","#F07040","#40C0E0","#F040A0","#6080F0"];
  const save=()=>{if(!name.trim()||!target)return;onSave({name:name.trim(),target:parseFloat(target)||0,saved:parseFloat(saved)||0,icon,color});};
  const inp=mkInp(T);
  return(
    <GModal onClose={onClose} title={initial?"Edit goal":"New savings goal"} T={T}>
      <SLbl T={T}>ICON</SLbl><div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:12}}>{GOAL_ICONS.map(ic=><button key={ic} onClick={()=>setIcon(ic)} style={{width:38,height:38,borderRadius:10,border:`1.5px solid ${ic===icon?color:T.inputBorder}`,background:ic===icon?`${color}14`:T.inputBg,fontSize:18,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>{ic}</button>)}</div>
      <SLbl T={T}>COLOUR</SLbl><div style={{display:"flex",gap:8,marginBottom:14}}>{COLORS.map(c=><button key={c} onClick={()=>setColor(c)} style={{width:28,height:28,borderRadius:"50%",background:c,border:`3px solid ${c===color?"#fff":"transparent"}`,cursor:"pointer",flexShrink:0,boxShadow:c===color?`0 4px 12px ${c}88`:T.shadow}}/>)}</div>
      <SLbl T={T}>GOAL NAME</SLbl><input ref={ref} style={inp} placeholder="e.g. Trip to Bali, New apartment…" value={name} onChange={e=>setName(e.target.value)}/>
      <div style={{display:"flex",gap:10}}>
        <div style={{flex:1}}><SLbl T={T}>TARGET (€)</SLbl><input style={inp} type="number" placeholder="5000" value={target} onChange={e=>setTarget(e.target.value)} min="0"/></div>
        <div style={{flex:1}}><SLbl T={T}>SAVED SO FAR (€)</SLbl><input style={inp} type="number" placeholder="0" value={saved} onChange={e=>setSaved(e.target.value)} min="0"/></div>
      </div>
      <PBtn T={T} onClick={save} color={color}>{initial?"Save changes":"Create goal"}</PBtn>
      <SBtn T={T} onClick={onClose} style={{marginTop:8}}>Cancel</SBtn>
    </GModal>
  );
};

const MonthlyResetScreen=({monthlyReset,savingsGoals,onUpdate,onUpdateGoals,T,showToast})=>{
  const mk=curMonthKey(),d=new Date();
  const monthLabel=`${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const daysLeft=new Date(d.getFullYear(),d.getMonth()+1,0).getDate()-d.getDate();
  const items=monthlyReset[mk]!==undefined?monthlyReset[mk]:mkReset();
  const[editMode,setEditMode]=useState(false);const[showAdd,setShowAdd]=useState(false);
  const[newLabel,setNewLabel]=useState("");const[newAmount,setNewAmount]=useState("");const[newCat,setNewCat]=useState("bills");
  const[editAId,setEditAId]=useState(null);const[editAVal,setEditAVal]=useState("");
  const[tab,setTab]=useState("bills");const[goalModal,setGoalModal]=useState(null);
  const[depId,setDepId]=useState(null);const[depAmt,setDepAmt]=useState("");
  const[withId,setWithId]=useState(null);const[withAmt,setWithAmt]=useState("");
  const addRef=useRef();
  useEffect(()=>{if(showAdd)setTimeout(()=>addRef.current?.focus(),80);},[showAdd]);
  useEffect(()=>{if(monthlyReset[mk]===undefined)onUpdate(mk,mkReset());},[mk]);
  const persist=(next)=>onUpdate(mk,next);
  const toggle=(id)=>{const next=items.map(i=>i.id===id?{...i,checked:!i.checked}:i);persist(next);const item=items.find(i=>i.id===id);if(item&&!item.checked)showToast("✓ Done");};
  const addItem=()=>{if(!newLabel.trim())return;persist([...items,{id:genId(),cat:newCat,label:newLabel.trim(),amount:newAmount,checked:false}]);setNewLabel("");setNewAmount("");setShowAdd(false);showToast("Added ✓");};
  const delItem=(id)=>{persist(items.filter(i=>i.id!==id));showToast("Removed");};
  const resetAll=()=>{persist(items.map(i=>({...i,checked:false})));showToast("Reset 🔄");};
  const saveAmt=(id)=>{persist(items.map(i=>i.id===id?{...i,amount:editAVal}:i));setEditAId(null);};
  const chk=items.filter(i=>i.checked);
  const totAmt=items.reduce((a,i)=>a+(parseFloat(i.amount)||0),0);
  const paidAmt=chk.reduce((a,i)=>a+(parseFloat(i.amount)||0),0);
  const done=chk.length,total=items.length,pct=total?Math.round((done/total)*100):0;
  const totalSaved=savingsGoals.reduce((a,g)=>a+(g.saved||0),0);
  const totalTarget=savingsGoals.reduce((a,g)=>a+(g.target||0),0);
  const deposit=(id)=>{const amt=parseFloat(depAmt)||0;if(!amt)return;onUpdateGoals(savingsGoals.map(g=>g.id===id?{...g,saved:Math.min((g.saved||0)+amt,g.target)}:g));setDepId(null);setDepAmt("");showToast(`+€${fmtMoney(amt)} ✓`);};
  const withdraw=(id)=>{const amt=parseFloat(withAmt)||0;if(!amt)return;onUpdateGoals(savingsGoals.map(g=>g.id===id?{...g,saved:Math.max((g.saved||0)-amt,0)}:g));setWithId(null);setWithAmt("");showToast(`-€${fmtMoney(amt)} ✓`);};
  const inp=mkInp(T);

  return(
    <div>
      <div style={{padding:"56px 24px 20px"}}><SLbl T={T}>Financial ritual</SLbl><div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-0.5px"}}>Monthly Reset</div><div style={{fontSize:14,color:T.text2,marginTop:4}}>{monthLabel} · {daysLeft} day{daysLeft!==1?"s":""} left</div></div>
      <div style={{padding:"0 24px"}}>
        <div style={{display:"flex",gap:5,marginBottom:20,padding:5,background:T.inputBg,backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",border:`1px solid ${T.inputBorder}`,borderRadius:18,boxShadow:T.inputShadow}}>
          {[{k:"bills",label:"💳 Bills"},{k:"savings",label:"🎯 Goals"}].map(t=>(
            <button key={t.k} onClick={()=>setTab(t.k)} style={{flex:1,padding:"10px 8px",borderRadius:13,border:"none",cursor:"pointer",fontSize:13,fontWeight:tab===t.k?700:400,color:tab===t.k?"#fff":T.text2,background:tab===t.k?`linear-gradient(160deg,${T.accent}F0,${T.accentD})`:"transparent",boxShadow:tab===t.k?`0 4px 14px ${T.accentGlow}, inset 0 1px 0 rgba(255,255,255,0.30)`:"none",transition:"all 0.22s"}}>{t.label}</button>
          ))}
        </div>

        {tab==="bills"&&(<>
          <GC T={T} style={{padding:"20px",marginBottom:14}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}><div><div style={{fontSize:13,fontWeight:600,color:T.text2}}>{done} of {total} paid</div><div style={{fontSize:12,color:T.text3,marginTop:2}}>{pct===100?"All closed ✦":pct>=50?"More than halfway.":"Let's get it done."}</div></div><div style={{fontSize:34,fontWeight:900,color:T.accent,letterSpacing:"-1px"}}>{pct}%</div></div>
            {totAmt>0&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,paddingBottom:12,borderBottom:`1px solid ${T.borderLow}`}}><span style={{fontSize:13,color:T.text3}}>Paid</span><span style={{fontSize:15,fontWeight:800,color:T.accent}}>€{fmtMoney(paidAmt)} <span style={{fontSize:12,fontWeight:400,color:T.text3}}>/ €{fmtMoney(totAmt)}</span></span></div>}
            <PBar pct={pct} T={T}/>
          </GC>
          <div style={{display:"flex",gap:8,marginBottom:14}}>
            <GPill T={T} active={showAdd} onClick={()=>setShowAdd(s=>!s)} style={{flex:1,padding:"11px",fontSize:13,fontWeight:700}}>+ Add bill</GPill>
            <GPill T={T} active={editMode} color={T.red} onClick={()=>setEditMode(e=>!e)} style={{flex:1,padding:"11px",fontSize:13,fontWeight:700}}>{editMode?"Done":"Edit"}</GPill>
            <IBtn T={T} onClick={resetAll} style={{width:44,height:44,borderRadius:12}}><Icon name="refresh" size={15} color={T.text2}/></IBtn>
          </div>
          {showAdd&&<div style={{background:T.inputBg,backdropFilter:"blur(16px)",WebkitBackdropFilter:"blur(16px)",border:`1px solid ${T.inputBorder}`,borderRadius:18,padding:"16px",marginBottom:14}}>
            <input ref={addRef} value={newLabel} onChange={e=>setNewLabel(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addItem()} placeholder="Bill name" style={inp}/>
            <div style={{display:"flex",gap:8,marginBottom:12}}>
              <div style={{flex:1}}><SLbl T={T}>AMOUNT (€)</SLbl><input type="number" value={newAmount} onChange={e=>setNewAmount(e.target.value)} placeholder="0.00" style={{...inp,marginBottom:0}}/></div>
              <div style={{flex:1}}><SLbl T={T}>CATEGORY</SLbl><div style={{display:"flex",gap:4}}>{CATS.map(c=><button key={c} onClick={()=>setNewCat(c)} style={{flex:1,padding:"10px 2px",borderRadius:10,border:`1.5px solid ${newCat===c?CAT_C[c]:T.inputBorder}`,background:newCat===c?`${CAT_C[c]}14`:T.inputBg,fontSize:15,cursor:"pointer"}}>{CAT_E[c]}</button>)}</div></div>
            </div>
            <div style={{display:"flex",gap:8}}><PBtn T={T} onClick={addItem} style={{marginTop:0}}>Add</PBtn><SBtn T={T} onClick={()=>{setShowAdd(false);setNewLabel("");}} style={{marginTop:0}}>Cancel</SBtn></div>
          </div>}
          {CATS.map(cat=>{
            const catItems=items.filter(i=>i.cat===cat);if(!catItems.length)return null;
            const cc=CAT_C[cat],catTot=catItems.reduce((a,i)=>a+(parseFloat(i.amount)||0),0);
            return(<div key={cat} style={{marginBottom:20}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}><div style={{width:3,height:14,borderRadius:99,background:cc}}/><SLbl T={T}>{CAT_L[cat]}</SLbl><div style={{flex:1}}/>{catTot>0&&<span style={{fontSize:11,fontWeight:700,color:cc}}>€{fmtMoney(catTot)}</span>}</div>
              {catItems.map((item,idx)=>(
                <div key={item.id}><div style={{display:"flex",alignItems:"center",gap:12,padding:"12px 0",borderBottom:idx<catItems.length-1?`1px solid ${T.borderLow}`:"none"}}>
                  <Checkbox done={item.checked} onToggle={()=>toggle(item.id)} T={T} color={cc} square/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:15,fontWeight:500,color:item.checked?T.text3:T.text,textDecoration:item.checked?"line-through":"none"}}>{CAT_E[item.cat]} {item.label}</div>
                    {editAId===item.id?(
                      <div style={{display:"flex",gap:6,marginTop:6,alignItems:"center"}}><span style={{fontSize:13,color:T.text2}}>€</span><input autoFocus type="number" value={editAVal} onChange={e=>setEditAVal(e.target.value)} onKeyDown={e=>e.key==="Enter"&&saveAmt(item.id)} style={{width:100,padding:"5px 8px",borderRadius:8,background:T.inputBg,border:`1px solid ${T.inputBorder}`,fontSize:13,fontFamily:"inherit",color:T.text,outline:"none"}}/><GPill T={T} active onClick={()=>saveAmt(item.id)} style={{padding:"5px 10px",fontSize:12}}>Save</GPill><button onClick={()=>setEditAId(null)} style={{padding:"5px 8px",borderRadius:8,background:"none",border:"none",color:T.text3,cursor:"pointer",fontSize:12}}>✕</button></div>
                    ):(
                      <div style={{display:"flex",alignItems:"center",gap:6,marginTop:2}}>{item.amount?<span style={{fontSize:12,fontWeight:700,color:item.checked?T.text3:cc}}>€{fmtMoney(item.amount)}</span>:<span style={{fontSize:12,color:T.text3}}>No amount</span>}<button onClick={()=>{setEditAId(item.id);setEditAVal(item.amount||"");}} style={{fontSize:11,color:T.text3,background:"none",border:"none",cursor:"pointer",textDecoration:"underline"}}>edit</button></div>
                    )}
                  </div>
                  {editMode&&<IBtn T={T} onClick={()=>delItem(item.id)} style={{width:28,height:28,borderRadius:8}}><Icon name="trash" size={11} color={T.red}/></IBtn>}
                </div></div>
              ))}
            </div>);
          })}
        </>)}

        {tab==="savings"&&(<>
          <GC T={T} style={{padding:"20px",marginBottom:14}}>
            <div style={{fontSize:12,fontWeight:600,color:T.text3,marginBottom:4}}>Total saved</div>
            <div style={{fontSize:38,fontWeight:900,color:T.accent,letterSpacing:"-1.5px",lineHeight:1}}>€{fmtMoney(totalSaved)}</div>
            {totalTarget>0&&<><div style={{fontSize:13,color:T.text3,marginTop:4}}>of €{fmtMoney(totalTarget)} target</div><div style={{marginTop:14}}><PBar pct={Math.min(100,Math.round((totalSaved/totalTarget)*100))} T={T}/></div></>}
          </GC>
          <button onClick={()=>setGoalModal("new")} style={{width:"100%",padding:"13px",borderRadius:20,background:T.glass,backdropFilter:"blur(24px) saturate(180%)",WebkitBackdropFilter:"blur(24px) saturate(180%)",border:`1.5px dashed ${T.accent}55`,fontSize:14,fontWeight:700,color:T.accent,cursor:"pointer",marginBottom:14,boxShadow:`${T.shadow}, ${T.specular}`}}>+ New savings goal</button>
          {savingsGoals.length===0?<div style={{textAlign:"center",padding:"36px 0"}}><div style={{fontSize:40,marginBottom:12,opacity:0.25}}>🎯</div><div style={{fontSize:15,color:T.text2,fontWeight:500}}>No goals yet.</div></div>:(
            savingsGoals.map(goal=>{
              const gPct=goal.target>0?Math.min(100,Math.round(((goal.saved||0)/goal.target)*100)):0;
              const rem=Math.max(0,(goal.target||0)-(goal.saved||0));
              const done2=gPct>=100;
              return(<GC key={goal.id} T={T} style={{padding:"18px",marginBottom:12,border:done2?`1px solid ${goal.color}55`:undefined}}>
                <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:14}}>
                  <div style={{width:44,height:44,borderRadius:14,background:`${goal.color}14`,border:`1px solid ${goal.color}33`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>{goal.icon}</div>
                  <div style={{flex:1,minWidth:0}}><div style={{fontSize:15,fontWeight:700,color:T.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{goal.name}</div><div style={{fontSize:12,color:T.text2,marginTop:1}}>{done2?"✨ Goal reached!":rem>0?`€${fmtMoney(rem)} to go`:""}</div></div>
                  <div style={{display:"flex",gap:5}}><IBtn T={T} onClick={()=>setGoalModal(goal)} style={{width:30,height:30,borderRadius:9}}><Icon name="edit" size={12} color={T.text3}/></IBtn><IBtn T={T} onClick={()=>{onUpdateGoals(savingsGoals.filter(g=>g.id!==goal.id));showToast("Removed");}} style={{width:30,height:30,borderRadius:9}}><Icon name="trash" size={12} color={T.red}/></IBtn></div>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}><span style={{fontSize:20,fontWeight:900,color:goal.color}}>€{fmtMoney(goal.saved||0)}</span><span style={{fontSize:13,fontWeight:600,color:done2?goal.color:T.text3}}>{gPct}%</span></div>
                <PBar pct={gPct} T={T} color={goal.color}/>
                <div style={{marginTop:14}}/>
                {!done2&&<div style={{display:"flex",gap:8}}><GPill T={T} active color={goal.color} onClick={()=>{setDepId(depId===goal.id?null:goal.id);setDepAmt("");setWithId(null);}} style={{flex:1,padding:"9px",fontSize:13,fontWeight:700}}>+ Add</GPill><GPill T={T} onClick={()=>{setWithId(withId===goal.id?null:goal.id);setWithAmt("");setDepId(null);}} style={{flex:1,padding:"9px",fontSize:13}}>− Withdraw</GPill></div>}
                {depId===goal.id&&<div style={{display:"flex",gap:8,marginTop:10,alignItems:"center"}}><span style={{fontSize:15,color:T.text2}}>€</span><input autoFocus type="number" value={depAmt} onChange={e=>setDepAmt(e.target.value)} onKeyDown={e=>e.key==="Enter"&&deposit(goal.id)} placeholder="Amount" min="0" style={{...inp,flex:1,marginBottom:0}}/><PBtn T={T} onClick={()=>deposit(goal.id)} color={goal.color} style={{width:"auto",padding:"12px 16px",marginTop:0}}>Add</PBtn></div>}
                {withId===goal.id&&<div style={{display:"flex",gap:8,marginTop:10,alignItems:"center"}}><span style={{fontSize:15,color:T.text2}}>€</span><input autoFocus type="number" value={withAmt} onChange={e=>setWithAmt(e.target.value)} onKeyDown={e=>e.key==="Enter"&&withdraw(goal.id)} placeholder="Amount" min="0" style={{...inp,flex:1,marginBottom:0}}/><SBtn T={T} onClick={()=>withdraw(goal.id)} style={{width:"auto",padding:"12px 16px",marginTop:0}}>OK</SBtn></div>}
              </GC>);
            })
          )}
        </>)}

        <GC T={T} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",marginTop:8,borderRadius:14}}><Icon name="shield" size={13} color={T.text3}/><span style={{fontSize:12,color:T.text3}}>No bank connection. Data never leaves your device.</span></GC>
      </div>
      {goalModal&&<GoalModal initial={goalModal==="new"?null:goalModal} onSave={(data)=>{if(goalModal==="new")onUpdateGoals([...savingsGoals,{id:genId(),...data}]);else onUpdateGoals(savingsGoals.map(g=>g.id===goalModal.id?{...g,...data}:g));setGoalModal(null);showToast(goalModal==="new"?"Goal created ✦":"Updated ✓");}} onClose={()=>setGoalModal(null)} T={T}/>}
    </div>
  );
};

// ─── STATS ───────────────────────────────────────────────────────────────────
const StatsScreen=({tasks,streakData,reflections,focusSessions,monthlyReset,savingsGoals,boards,T})=>{
  const td=todayStr(),mk=curMonthKey();
  const last7=Array.from({length:7},(_,i)=>{const ds=offsetStr(i-6),dt=getForDate(tasks,ds),dn=dt.filter(t=>isDone(tasks,t.id,ds));return{ds,label:new Date(ds+"T00:00:00").toLocaleDateString("en-US",{weekday:"short"}),pct:dt.length?Math.round((dn.length/dt.length)*100):0,total:dt.length};});
  const totalDone=tasks.reduce((a,t)=>a+(t.completedDates?.length||0),0);
  const valid=last7.filter(d=>d.total>0),avg=valid.length?Math.round(valid.reduce((a,d)=>a+d.pct,0)/valid.length):0;
  const snap=getForDate(tasks,td),snapDone=snap.filter(t=>isDone(tasks,t.id,td));
  const reflCount=Object.keys(reflections||{}).length;
  const ri=(monthlyReset||{})[mk]!==undefined?(monthlyReset||{})[mk]:mkReset();
  const rd=ri.filter(i=>i.checked).length,rp=ri.length?Math.round((rd/ri.length)*100):0;
  const totalSaved=(savingsGoals||[]).reduce((a,g)=>a+(g.saved||0),0);
  return(
    <div>
      <div style={{padding:"56px 24px 20px"}}><SLbl T={T}>Your progress</SLbl><div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-0.5px"}}>Statistics</div></div>
      <div style={{padding:"0 24px"}}>
        <GC T={T} style={{padding:"20px",marginBottom:14}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}><Icon name="flame" size={18} color={T.accent}/><span style={{fontSize:13,color:T.text2,fontWeight:500}}>Current streak</span></div>
          <div style={{fontSize:44,fontWeight:900,color:T.accent,letterSpacing:"-1.5px",lineHeight:1}}>{streakData.current}<span style={{fontSize:18,fontWeight:500,marginLeft:6,color:T.text3}}>days</span></div>
          <div style={{fontSize:12,color:T.text3,marginTop:8}}>Best: <b style={{color:T.text2}}>{streakData.longest} days</b></div>
        </GC>
        <div style={{display:"flex",gap:12,marginBottom:0}}>
          <GC T={T} style={{flex:1,padding:"16px"}}><div style={{fontSize:30,fontWeight:900,color:T.text,letterSpacing:"-1px",lineHeight:1,marginBottom:4}}>{totalDone}</div><div style={{fontSize:12,color:T.text2}}>Completed</div></GC>
          <GC T={T} style={{flex:1,padding:"16px"}}><div style={{fontSize:30,fontWeight:900,color:T.accent,letterSpacing:"-1px",lineHeight:1,marginBottom:4}}>{avg}%</div><div style={{fontSize:12,color:T.text2}}>7-day avg</div></GC>
          <GC T={T} style={{flex:1,padding:"16px"}}><div style={{fontSize:30,fontWeight:900,color:T.blue,letterSpacing:"-1px",lineHeight:1,marginBottom:4}}>{focusSessions||0}</div><div style={{fontSize:12,color:T.text2}}>Focus sessions</div></GC>
        </div>
        {(boards||[]).length>0&&<GC T={T} style={{padding:"14px 16px",marginTop:12}}><div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:18}}>◈</span><div style={{fontSize:14,fontWeight:700,color:T.text}}>{boards.length} capsule{boards.length>1?"s":""}</div><span style={{fontSize:13,fontWeight:800,color:T.accent,marginLeft:"auto"}}>{(boards||[]).reduce((a,b)=>a+b.items.length,0)} items</span></div><div style={{fontSize:13,color:T.text2}}>Your vision is taking shape.</div></GC>}
        {(savingsGoals||[]).length>0&&<GC T={T} style={{padding:"14px 16px",marginTop:12}}><div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:18}}>🎯</span><div style={{fontSize:14,fontWeight:700,color:T.text}}>{(savingsGoals||[]).length} savings goal{(savingsGoals||[]).length>1?"s":""}</div><span style={{fontSize:13,fontWeight:800,color:T.accent,marginLeft:"auto"}}>€{fmtMoney(totalSaved)}</span></div><div style={{fontSize:13,color:T.text2}}>saved across all goals</div></GC>}
        {reflCount>0&&<GC T={T} style={{padding:"14px 16px",marginTop:12}}><div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><span style={{fontSize:18}}>🌙</span><div style={{fontSize:14,fontWeight:700,color:T.text}}>{reflCount} reflection{reflCount>1?"s":""}</div></div><div style={{fontSize:13,color:T.text2}}>Building self-awareness — one day at a time.</div></GC>}
        <GC T={T} style={{padding:"18px",marginTop:12}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}><span style={{fontSize:14,fontWeight:700,color:T.text}}>💳 Monthly Reset</span><span style={{fontSize:13,color:T.text2}}>{rd}/{ri.length}</span></div>
          <PBar pct={rp} T={T} color={T.green}/>
          {rp===100&&<div style={{fontSize:12,color:T.green,fontWeight:600,marginTop:8}}>Month fully closed ✦</div>}
        </GC>
        <GC T={T} style={{padding:"18px",marginTop:12}}>
          <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:18}}>This week</div>
          <div style={{display:"flex",alignItems:"flex-end",gap:8,height:70}}>
            {last7.map(d=>(
              <div key={d.ds} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:5}}>
                <div style={{width:"80%",height:d.total===0?4:Math.max(4,Math.round((d.pct/100)*56)),alignSelf:"flex-end",borderRadius:"5px 5px 3px 3px",overflow:"hidden",background:T.inputBg,border:`1px solid ${T.inputBorder}`,position:"relative",boxShadow:d.ds===td?`0 0 12px ${T.accentGlow}`:undefined}}>
                  {d.pct>0&&<div style={{position:"absolute",bottom:0,left:0,right:0,height:`${d.pct}%`,background:d.ds===td?`linear-gradient(180deg,${T.accent}F0,${T.accentD})`:d.pct===100?`linear-gradient(180deg,${T.green}EE,${T.green}AA)`:T.accentBg,transition:"height 0.5s"}}/>}
                </div>
                <span style={{fontSize:10,color:d.ds===td?T.accent:T.text3,fontWeight:d.ds===td?700:400}}>{d.label}</span>
              </div>
            ))}
          </div>
        </GC>
        <GC T={T} style={{padding:"18px",marginTop:12}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}><span style={{fontSize:14,fontWeight:700,color:T.text}}>Today</span><span style={{fontSize:13,color:T.text2}}>{snapDone.length}/{snap.length}</span></div>
          <PBar pct={snap.length?Math.round((snapDone.length/snap.length)*100):0} T={T}/>
        </GC>
        <GC T={T} style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",marginTop:12,borderRadius:14}}><Icon name="shield" size={13} color={T.text3}/><span style={{fontSize:12,color:T.text3}}>All data stored locally. Nothing leaves your device.</span></GC>
      </div>
    </div>
  );
};

// ─── ROOT ────────────────────────────────────────────────────────────────────
export default function App() {
  const[data,setData]             = useState(()=>loadData()||blank());
  const[tab,setTab]               = useState("home");
  const[selectedDate,setSelectedDate] = useState(todayStr());
  const[toast,setToast]           = useState(null);
  const[showBrief,setShowBrief]   = useState(false);
  const[showReflect,setShowReflect] = useState(false);

  const{tasks,inbox,streakData,reflections,monthlyReset,savingsGoals,boards,focusSessions,onboarded,dark}=data;
  const T=dark?DARK:LIGHT;

  useEffect(()=>{
    if(!onboarded)return;
    const h=new Date().getHours(),k=`lit_brief_${todayStr()}_${h<12?"am":"pm"}`;
    if(!sessionStorage.getItem(k)){sessionStorage.setItem(k,"1");setTimeout(()=>setShowBrief(true),900);}
  },[onboarded]);
  useEffect(()=>saveData(data),[data]);

  const upd=fn=>setData(p=>fn(p));
  const showToast=useCallback((msg)=>{setToast(msg);setTimeout(()=>setToast(null),2400);},[]);

  const addTask   =(d)=>upd(p=>({...p,tasks:[...p.tasks,{id:genId(),...d,completedDates:[]}]}));
  const editTask  =(id,d)=>upd(p=>({...p,tasks:p.tasks.map(t=>t.id===id?{...t,...d}:t)}));
  const delTask   =(id)=>upd(p=>({...p,tasks:p.tasks.filter(t=>t.id!==id)}));
  const togTask   =(id,ds)=>upd(p=>{const tasks=p.tasks.map(t=>{if(t.id!==id)return t;const cd=t.completedDates||[];return{...t,completedDates:cd.includes(ds)?cd.filter(x=>x!==ds):[...cd,ds]};});return{...p,tasks,streakData:calcStreak(tasks,p.streakData)};});
  const addInbox  =(text)=>upd(p=>({...p,inbox:[{id:genId(),text,createdAt:new Date().toISOString()},...p.inbox]}));
  const delInbox  =(id)=>upd(p=>({...p,inbox:p.inbox.filter(i=>i.id!==id)}));
  const schedInbox=(id,d)=>upd(p=>({...p,tasks:[...p.tasks,{id:genId(),...d,completedDates:[]}],inbox:p.inbox.filter(i=>i.id!==id)}));
  const saveRefl  =(ans)=>upd(p=>({...p,reflections:{...p.reflections,[todayStr()]:ans}}));
  const updReset  =(mk,items)=>upd(p=>({...p,monthlyReset:{...(p.monthlyReset||{}),[mk]:items}}));
  const updGoals  =(goals)=>upd(p=>({...p,savingsGoals:goals}));
  const updBoards =(b)=>upd(p=>({...p,boards:b}));
  const focusDone =()=>{upd(p=>({...p,focusSessions:(p.focusSessions||0)+1}));showToast("🎯 Focus session done!");};

  const mk=curMonthKey();
  const resetItems=(monthlyReset||{})[mk]!==undefined?(monthlyReset||{})[mk]:mkReset();
  const resetPending=resetItems.some(i=>!i.checked);
  const resetAllDone=resetItems.every(i=>i.checked);

  if(!onboarded)return(
    <div style={{maxWidth:480,margin:"0 auto",fontFamily:"'Inter',-apple-system,BlinkMacSystemFont,sans-serif"}}>
      <Onboarding onDone={()=>upd(p=>({...p,onboarded:true}))} T={T}/>
    </div>
  );

  const NAV=[
    {id:"home",    label:"Today",   icon:"home"},
    {id:"inbox",   label:"Inbox",   icon:"inbox"},
    {id:"capsule", label:"Capsule", icon:"diamond"},
    {id:"reset",   label:"Reset",   icon:"wallet"},
    {id:"stats",   label:"Stats",   icon:"chart"},
  ];

  return(
    <Bg T={T}>
      <div style={{maxWidth:480,margin:"0 auto",fontFamily:"'Inter',-apple-system,BlinkMacSystemFont,sans-serif",color:T.text,paddingBottom:90,minHeight:"100vh",transition:"color 0.3s"}}>

        {/* Dark/Light toggle */}
        <button onClick={()=>upd(p=>({...p,dark:!p.dark}))} style={{position:"fixed",top:16,right:"calc(50% - 240px + 20px)",background:T.glass,backdropFilter:"blur(24px) saturate(180%)",WebkitBackdropFilter:"blur(24px) saturate(180%)",border:`1px solid ${T.border}`,borderRadius:99,padding:"7px 14px",cursor:"pointer",display:"flex",alignItems:"center",gap:6,zIndex:60,boxShadow:`${T.shadow}, ${T.specular}`}}>
          <Icon name={dark?"sun":"moon"} size={14} color={T.accent}/>
          <span style={{fontSize:12,fontWeight:600,color:T.text2}}>{dark?"Light":"Dark"}</span>
        </button>

        {tab==="home"    &&<HomeScreen tasks={tasks} onToggle={togTask} onAdd={addTask} onEdit={editTask} onDelete={delTask} selectedDate={selectedDate} setSelectedDate={setSelectedDate} streakData={streakData} T={T} showToast={showToast} inbox={inbox} onOpenReflection={()=>setShowReflect(true)} resetPending={resetPending}/>}
        {tab==="inbox"   &&<InboxScreen inbox={inbox} onSchedule={schedInbox} onDeleteInbox={delInbox} onAddToInbox={addInbox} T={T} showToast={showToast}/>}
        {tab==="focus"   &&<FocusTimer T={T} onComplete={focusDone}/>}
        {tab==="capsule" &&<CapsuleScreen boards={boards||[]} onUpdateBoards={updBoards} T={T} showToast={showToast}/>}
        {tab==="reset"   &&<MonthlyResetScreen monthlyReset={monthlyReset||{}} savingsGoals={savingsGoals||[]} onUpdate={updReset} onUpdateGoals={updGoals} T={T} showToast={showToast}/>}
        {tab==="stats"   &&<StatsScreen tasks={tasks} streakData={streakData} reflections={reflections||{}} focusSessions={focusSessions||0} monthlyReset={monthlyReset||{}} savingsGoals={savingsGoals||[]} boards={boards||[]} T={T}/>}

        {toast&&<Toast msg={toast} T={T}/>}
        {showBrief&&<MorningBrief tasks={tasks} inbox={inbox} streakData={streakData} onDismiss={()=>setShowBrief(false)} T={T}/>}
        {showReflect&&<EveningReflection tasks={tasks} onSave={ans=>{saveRefl(ans);setShowReflect(false);showToast("Reflection saved 🌙");}} onClose={()=>setShowReflect(false)} T={T}/>}

        {/* Liquid Glass Nav */}
        <nav style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,background:T.navBg,backdropFilter:"blur(32px) saturate(180%)",WebkitBackdropFilter:"blur(32px) saturate(180%)",borderTop:`1px solid ${T.border}`,display:"flex",justifyContent:"space-around",padding:"10px 0 24px",zIndex:50,boxShadow:`0 -1px 0 ${T.border}, 0 -4px 20px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.60)`}}>
          {NAV.map(item=>(
            <button key={item.id} onClick={()=>setTab(item.id)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,background:"none",border:"none",cursor:"pointer",color:tab===item.id?T.accent:T.text3,fontSize:10,fontWeight:tab===item.id?700:400,transition:"all 0.22s",padding:"2px 12px",position:"relative"}}>
              <div style={{width:42,height:42,borderRadius:14,display:"flex",alignItems:"center",justifyContent:"center",background:tab===item.id?T.accentBg:T.glass,backdropFilter:"blur(16px) saturate(160%)",WebkitBackdropFilter:"blur(16px) saturate(160%)",border:`1px solid ${tab===item.id?T.accent+"55":T.border}`,boxShadow:tab===item.id?`0 4px 14px ${T.accentGlow}, ${T.specular}`:`${T.shadow}, ${T.specular}`,transition:"all 0.22s"}}>
                <Icon name={item.icon} size={20} color={tab===item.id?T.accent:T.text3}/>
              </div>
              {item.label}
              {item.id==="inbox"&&inbox.length>0&&<div style={{position:"absolute",top:0,right:8,width:15,height:15,borderRadius:"50%",background:`linear-gradient(135deg,${T.blue}F0,${T.blue}CC)`,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 2px 8px ${T.blue}55`}}><span style={{fontSize:9,fontWeight:800,color:"#fff"}}>{inbox.length>9?"9+":inbox.length}</span></div>}
              {item.id==="reset"&&resetPending&&!resetAllDone&&<div style={{position:"absolute",top:0,right:9,width:8,height:8,borderRadius:"50%",background:T.green,boxShadow:`0 2px 6px ${T.green}88`}}/>}
              {item.id==="reset"&&resetAllDone&&<div style={{position:"absolute",top:0,right:8,fontSize:10}}>✦</div>}
            </button>
          ))}
        </nav>
      </div>
    </Bg>
  );
}
