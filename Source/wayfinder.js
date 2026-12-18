// Small ink drawings share a 28-unit grid. The compass marks the exploration menu.
const items=[
 ['walk','Walk here','M13 6a2.3 2.3 0 1 1 4.6 0 2.3 2.3 0 1 1-4.6 0 M10 24l3-8 2-6 3 5 5 1 M14 10l-5 2-3 5 M13 16l5 3 1 5'],
 ['orbit','Globe','M4 15a10 10 0 1 0 20 0 10 10 0 1 0-20 0 M5 13q9 4 18-1 M14 5q-9 10 0 20 9-10 0-20 M21 3v5 M18.5 5.5h5'],
 ['map','Atlas','M3 7l7-3 8 3 7-3v17l-7 3-8-3-7 3Z M10 4v17 M18 7v17 M5 16l2-3 4 1 4-4 3 3 4-2'],
 ['civil','Civilizations','M3 24h22 M5 23V12l5-5 5 5v11 M3 13l7-7 6 7 M15 16l5-4 4 4v7 M9 24v-6h3v6 M19 12V4l5 2-5 2 M9 13h2'],
 ['far','Explore','M14 3a11 11 0 1 0 0 22 11 11 0 1 0 0-22 M14 1v4 M14 23v4 M1 14h4 M23 14h4 M20 7l-4 9-9 5 5-9Z M12 12l4 4'],
 ['list','Follow a life','M2 14Q14-1 26 14 14 29 2 14Z M9.5 14a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0 M14 2v2 M5 5l2 2 M23 5l-2 2'],
 ['goods','Markets','M4 13v10h20V13 M2 11l4-6h16l4 6Q23 17 20 11 17 17 14 11 11 17 8 11 5 17 2 11 M8 11l2-6 M14 11V5 M20 11l-2-6 M8 23v-6h5v6 M17 17h4'],
 ['sky','Sky & sea','M3 18q3-3 6 0t6 0 6 0 5 0 M4 23q3-3 6 0t6 0 6 0 M8 14a6 6 0 0 1 12 0 M14 2v3 M4 7l2 2 M24 7l-2 2']
]
export function wayfinder(){
 return '<nav id="planetNav" aria-label="World">'+items.map(([key,title,d])=>
 '<button '+(key==='walk'?'id="walkBtn" ':'')+'data-key="'+key+'" aria-label="'+title+'"><svg aria-hidden="true" viewBox="0 0 28 28"><path d="'+d+'"/></svg><span>'+title+'</span></button>'
 ).join('')+'</nav>'
}
