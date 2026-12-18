// Original cut-paper lettering, chart ornaments and clock face.
const ink='#fff1c9', ochre='#ffbc4c'
export function wordmark(){
const letters={
G:'M46 7Q38 0 27 1Q-1 1 1 47Q1 84 26 85L47 81L48 39L24 40L25 55L33 54L32 69Q16 75 17 41Q17 4 41 23Z',
D:'M2 2L4 85Q50 89 48 41Q49 -3 2 2M19 17Q32 16 31 44Q31 68 18 69Z',
C:'M45 5Q2 -12 2 43Q1 98 46 82L43 64Q17 79 19 42Q17 6 41 23Z',
O:'M25 0Q0 0 2 45Q1 88 25 86Q50 87 48 41Q48 0 25 0M24 16Q33 15 31 45Q32 70 25 70Q17 71 18 43Q17 15 24 16',
M:'M0 85L2 3L18 1L26 35L33 2L48 0L51 85L36 84L35 43L26 68L16 44L15 86Z',
P:'M4 85L1 2Q49 -7 48 29Q48 56 20 57L21 83ZM18 16L19 41Q32 42 31 27Q31 13 18 16',
L:'M1 0L18 2L19 68L43 66L45 84L3 86Z',
E:'M3 2L45 0L43 17L19 16L19 34L38 33L37 50L20 50L20 68L46 66L45 85L2 84Z',
X:'M0 0L19 2L26 28L34 0L50 3L35 42L51 86L32 84L24 57L16 86L0 83L15 41Z'}
let rays='',dots=''
for(let i=0;i<32;i++){let l=i%4===0?62:i%2===0?52:45;rays+=`<path transform="rotate(${11.25*i})" d="M-1.7 -39 L0 -${l} L1.7 -39Z"/>`}
for(let i=0;i<12;i++){let x=i*29+19;dots+=`<circle cx="${x}" cy="${12+Math.sin(i*5)*9}" r="${i%3===0?1.7:.8}"/>`}
return `<svg viewBox="-9 -12 392 254" role="img" aria-label="God Complex">
<defs><filter id="rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence baseFrequency=".21" numOctaves="3" seed="6" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2"/></filter></defs>
<g fill="${ochre}">${dots}<g transform="translate(184 65)"><g class="rays">${rays}</g><circle r="34"/><path d="M-30 0Q0 -31 30 0Q0 30 -30 0" fill="#0b2532"/><circle r="10" fill="${ink}"/><circle r="5" fill="#0b2532"/></g>
<path d="M6 70l40 -3 9 -7 9 7 24 3-24 2-9 7-9 -7ZM280 69l31 -3 8 -7 9 8 40 3-40 2-9 8-8 -8Z"/></g>
<g fill="${ink}" fill-rule="evenodd" filter="url(#rough)">
<path transform="translate(74 21) rotate(-6) scale(1.23)" d="${letters.G}"/>
<path transform="translate(234 12) rotate(5) scale(1.24)" d="${letters.D}"/>
${[...'COMPLEX'].map((c,i)=>`<path transform="translate(${i*53} ${128+[7,3,0,-3,-1,2,6][i]}) rotate(${[-4,-3,-1,1,0,2,3][i]} 25 43)" d="${letters[c]}"/>`).join('')}
</g><g stroke="${ochre}" stroke-width="1.5" fill="none"><path d="M8 231 Q190 200 361 230M33 231Q150 209 243 219"/></g></svg>`}
export function dial(h,time){
let ticks=''
for(let i=0;i<24;i++)ticks+=`<path transform="rotate(${i*15})" d="M0 -36v${i%6?3:7}"/>`
return `<svg width="92" height="92" viewBox="-46 -46 92 92" fill="none" stroke="#ffe4a5"><path d="M-41 0A41 40 0 1 1 41 1A41 41 0 0 1-41 0" fill="#0a2634c7"/><path d="M-38 7Q-32 44 6 41Q42 37 40 -5"/>${ticks}<g transform="rotate(${(h-12)*15})"><circle cy="-39" r="6" fill="#ffb22d"/><path fill="#d9efff" d="M-5 36Q3 43 4 34A6 6 0 1 1 -5 36"/></g><text x="0" y="6" font-size="19" text-anchor="middle" fill="#fff3d7" stroke="none">${time}</text></svg>`}
export function chart(){
let r=741,rand=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296),stars=''
for(let i=0;i<100;i++){
let x=rand()*1000,y=rand()*670
stars+=`<path opacity="${.2+rand()*.6}" transform="translate(${x} ${y}) scale(${.14+rand()**4*.87})" d="M0 -6L1 -1 5 0 1 1 0 6 -1 1 -5 0 -1 -1Z"/>`}
return `<svg id="chart" viewBox="0 0 1000 670" preserveAspectRatio="none" fill="${ink}">${stars}<g stroke="${ink}" fill="none" opacity=".3" stroke-width=".7">
<path d="M-10 86 Q308 -99 445 112T850 93T1200 190M-40 82 Q305 -101 444 109T850 90T1200 185" stroke-dasharray="3 7"/>
<path d="M23 587Q6 372 56 246T-15 47M32 616Q8 372 61 244T-12 45M35 619Q13 372 67 244T-9 45M41 632Q14 372 71 242T-5 41"/>
<path d="M295 720Q523 552 683 592T1060 500" stroke-dasharray="3 7"/></g></svg>`}

