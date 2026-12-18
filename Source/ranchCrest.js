// Hand-cut collegiate glyphs. Coordinates use a 20 by 30 em square.
const alphabet={
 S:'M4 0H16L20 4V10H13V6H7V12H16L20 16V26L16 30H4L0 26V20H7V24H13V18H4L0 14V4Z',
 U:'M0 0H8V5H7V24H13V5H12V0H20V26L16 30H4L0 26Z',
 N:'M0 30V0H6L14 16V0H20V30H14L6 14V30Z',
 D:'M0 0H15L20 5V25L15 30H0V25H2V5H0ZM8 6V24H12L14 22V8L12 6Z',
 A:'M0 30V25H1L6 0H14L19 25H20V30H12V24H8V30ZM8 18H12L10 7Z',
 Y:'M0 0H8V5H7L10 12L13 5H12V0H20V6L13 19V25H15V30H5V25H7V19L0 6Z',
 H:'M0 0H8V5H7V12H13V5H12V0H20V5H19V25H20V30H12V25H13V18H7V25H8V30H0V25H1V5H0Z',
 I:'M3 0H17V6H13V24H17V30H3V24H7V6H3Z',
 L:'M0 0H10V5H8V24H14V19H20V30H0V25H2V5H0Z',
 R:'M0 0H16L20 4V14L16 18L20 25V30H13L9 19H7V30H0V25H1V5H0ZM7 6V13H13V6Z',
 C:'M4 0H16L20 4V11H13V6H7V24H13V19H20V26L16 30H4L0 26V4Z'
}
const navy='#162a3d',cream='#fff1cf',red='#af342a',gold='#ffc562'
function arch(str,y,scale,step,bend,fill){
 let paths=''
 for(let i=0;i<str.length;i++){
  const d=i-(str.length-1)/2
  if(str[i]===' ')continue
  paths+='<path transform="translate('+(177+step*d)+' '+(y+bend*d*d)+') rotate('+Math.atan(2*bend*d/step)*57.3+') scale('+scale+') translate(-10 -15)" d="'+alphabet[str[i]]+'"/>'
 }
 return '<g fill-rule="evenodd" fill="'+fill+'">'+paths+'</g>'
}
export function crest(){
 const shield='M47 68Q177 6 307 68L295 176Q277 244 177 269Q77 244 59 176Z'
 const title=arch('SUNDAY HILL',37,1.36,31,1.59,cream)
 const monogram=arch('SH',133,2.96,68,0,red)
 const star='M0 -11L2.7 -3.6L10.5 -3L4 1.4L6.4 9L0 4.9L-6.4 9L-4 1.4L-10.5 -3L-2.7 -3.6Z'
 const horns=[1,-1].map(k=>'<g transform="translate(177 0) scale('+k+' 1)"><path d="M65 117Q134 120 160 88Q151 133 92 143L68 146Z" fill="'+cream+'" stroke="'+navy+'" stroke-width="5"/><path d="M75 135Q123 130 147 107Q118 137 75 142" fill="'+gold+'"/><path transform="translate(98 165)" d="'+star+'" fill="'+gold+'"/></g>').join('')
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 354 280" role="img" aria-label="Sunday Hill Ranch"><g stroke-linejoin="round"><path d="'+shield+'" fill="'+navy+'" stroke="'+cream+'" stroke-width="8"/><path d="'+shield+'" fill="none" stroke="'+red+'" stroke-width="4"/><path d="'+shield+'" transform="translate(177 146) scale(.92) translate(-177 -146)" fill="none" stroke="'+cream+'" stroke-width="1.7" stroke-dasharray="4 4"/>'+horns+'<g stroke="'+cream+'" stroke-width="8">'+title+'</g><g stroke="'+navy+'" stroke-width="6">'+title+'</g><g stroke="'+red+'" stroke-width="1.6">'+title+'</g>'+title+'<g transform="translate(0 4)" stroke="'+gold+'" stroke-width="3">'+monogram+'</g><g stroke="'+cream+'" stroke-width="2.7">'+monogram+'</g>'+monogram+'<path fill="'+red+'" stroke="'+cream+'" stroke-width="4" d="M66 187H288L275 208L288 228H66L79 208Z"/>'+arch('RANCH',208,.97,30,0,cream)+'<path transform="translate(177 245) scale(.77)" d="'+star+'" fill="'+gold+'"/></g></svg>'
}
