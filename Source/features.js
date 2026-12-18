// Dimensions in the local, unscaled frame of Aster's working characters.
export function details(a,t,box,bob,lean=0){
 const seed=a.name.charCodeAt(1)+a.name.charCodeAt(0),coat=a.coat,skin=a.skin
 const hair=[0x3d2d2b,0xa34e27,0x6e402a,0x352c37,0xb9a391][seed%5]
 const trim=[0xf7c558,0xf0dfa8,0xa43832][seed%3],ink=0x2e2630
 a.portrait??={skin,hair,coat,beard:seed%4===1}
 const y=1.4+bob,z=lean*1.46
 box(0,1.195+bob,lean,.514,.078,.386,trim)
 box(.105,.964+bob,.185+lean,.158,.173,.034,0x815035)
 box(.105,1.02+bob,.207+lean,.156,.033,.035,0xf7b837)
 box(0,.704+bob,.206+lean,.099,.067,.035,0xffbb54)
 for(let j=0;j<3;j++)box(-.042,.839+bob+j*.114,.193+lean,.041,.042,.032,trim)
 if(a.inPOV)return
 box(0,y+.103,z-.063,.407,.226,.296,hair)
 box(0,y+.006,z+.22,.06,.069,.067,skin)
 box(0,y-.085,z+.227,.093,.019,.022,0x863d32)
 if(a.portrait.beard)box(0,y-.147,z+.164,.346,.087,.126,hair)
 for(let k of [-1,1]){
  box(.192*k,y,z,.065,.108,.095,skin)
  box(.17*k,y+.069,z+.1,.059,.144,.119,hair)
  box(.09*k,y+.042,z+.222,.038,Math.sin(t*1.3+seed)>.997?.008:.052,.028,ink)
  box(.09*k,y+.089,z+.213,.075,.018,.019,hair)
  box(k*.165,y+.12,z+.179,.078,.072,.088,hair)
 }
}
