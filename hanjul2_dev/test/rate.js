const fs=require('fs');const Core=eval(fs.readFileSync('src/core.js','utf8')+';Core');
for(const [s,noise] of [[1,60],[3,60],[10,60],[30,60],[30,8]]){let mv=0,u=0,cells=0,blk=0,stuck=0,G=0;
 for(let t=0;t<60;t++){const st=Core.newState(1,{stage:s,tries:t});st.moves=9999;st.goals=[{ty:'x',n:1e9,have:0}];let k=0;
  while(k<120){if(Core.isStuck(st)){stuck++;break}const m=Core.botMove(st,true,noise);for(let r=0;r<(m.ro||0);r++)st.tray[m.s]=Core.rotated(st.tray[m.s]);const ev=Core.place(st,m.s,m.a);k++;u+=ev.units;cells+=ev.cleared.length;if(ev.intr&&ev.intr.type==='block')blk++}
  mv+=k;G++}
 console.log('stage',s,'noise',noise,'avgMovesBeforeStuck',(mv/G).toFixed(0),'units/move',(u/mv).toFixed(3),'cellsPerFlavor/move',(cells/mv/6).toFixed(3),'blocks/move',(blk/mv).toFixed(3),'stuck%',(stuck/G*100).toFixed(0))}
