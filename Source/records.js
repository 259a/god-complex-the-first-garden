export const medals=[
['First spark','Awaken your first stone.',(s)=>s.stones.some(b=>b.p===1)],
['A thousand footsteps','Reach 100 living grazers.',s=>s.herd.length>=100],
['Ancestral memory','Reach generation six.',s=>s.herd.some(a=>a.g>=6)],
['The naturalist','Inspect an animal.',s=>s.inspected],
['Against the sun','Clear First light in 35 seconds.',s=>!s.level&&s.time<=35&&s.end==='Ascension'],
['Light touch','Win with at most three casts.',s=>s.end==='Ascension'&&s.casts<=3],
['The two houses','Finish with at least 40 of each colour.',s=>s.end==='Ascension'&&[0,1].every(k=>s.herd.filter(a=>a.k===k).length>=40)],
['A year in Eden','Pass four seasons in Free creation.',s=>s.level===6&&s.time>=180],
['Keeper of the gate','Beat The narrow gate.',(s,d)=>d.best[3]],
['The last ark','Beat The ark.',(s,d)=>d.best[4]],
['God complex','Finish all six islands.',(s,d)=>d.best.filter(Boolean).length===6],
['A gentle hand','Feed a single grazer.',s=>s.fed],
['Village keeper','Visit three different landmarks in one world.',s=>Object.keys(s.used||{}).length>=3],
['A hand in fate','Accept five offers in a single world.',s=>s.gifts>=5],
['Harvest moon','Collect milk and wool from the ranches.',s=>s.milk>0&&s.wool>0],
['The provisioner','Deliver supplies to both wild herds.',s=>s.deliveries>0]]
export const seasons=['Spring','Summer','Autumn','Winter']
