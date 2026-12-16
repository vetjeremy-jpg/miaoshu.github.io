export const GUIDE_KEY='moonlit-rail-guided-v1';
export const HOLD_MS=640;
export function step(state,event){
 switch(state){
  case 'tap':return event==='left-down'?'hold':state;
  case 'hold':return event==='right-down'?'holding':state;
  case 'holding':return event==='hold-complete'?'release':event==='right-up'||event==='cancel'?'hold':state;
  case 'release':return event==='right-up'?'complete':event==='cancel'?'hold':state;
  default:return state;
 }
}
