export const RATE=24, DAY=86400/RATE, HOURS_PER_SECOND=24/DAY
export const localHour=seconds=>(9.25+seconds*HOURS_PER_SECOND)%24
export const skipTo=(seconds,hour)=>((hour-localHour(seconds)+24)%24)/HOURS_PER_SECOND
export const migrateClock=state=>{
 if(state.calendarOffset==null)state.calendarOffset=state.time*(DAY/600-1)
 return state.calendarOffset
}
