import { mastery } from './times-tables'
export interface TableAttempt {table:number;multiplier:number;correct:boolean;ms:number;at:number;division?:boolean}
export type TablePlan={table:number;score:number;attempts:number;accuracy:number}
export function tablePlans(history:readonly TableAttempt[]):TablePlan[]{
 return Array.from({length:11},(_,i)=>i+2).map(table=>{
 const recent=history.filter(a=>a.table===table).slice(-36)
 return {table,score:mastery(recent),attempts:recent.length,accuracy:recent.length?Math.round(100*recent.filter(a=>a.correct).length/recent.length):0}
 })
}
export function weakestTables(history:readonly TableAttempt[],count=3):number[]{
 return tablePlans(history).sort((a,b)=>a.score-b.score||a.table-b.table).slice(0,count).map(x=>x.table)
}
export function weeklySummary(history:readonly TableAttempt[],now=Date.now()){
 const week=history.filter(a=>a.at>=now-7*86400000&&a.at<=now)
 const practiced=new Set(week.map(a=>a.table))
 return {attempts:week.length,correct:week.filter(a=>a.correct).length,days:new Set(week.map(a=>new Date(a.at).toDateString())).size,tables:[...practiced].sort((a,b)=>a-b),recommendations:weakestTables(history)}
}

/** Combine local practice, tug-of-war attempts and synced family progress.
 * Everything is keyed to the active child to prevent sibling mixing. */
export function tableAttemptsForPlayer(nickname: string, childId?: string, remote: readonly TableAttempt[] = []): TableAttempt[] {
 const result = new Map<string, TableAttempt>()
 const groups: TableAttempt[][] = [Array.isArray(remote) ? [...remote] : []]
 if (typeof window !== 'undefined') {
  for (const key of [childId, 'games:' + nickname.trim().toLowerCase()].filter(Boolean)) {
   try {
    const saved = JSON.parse(window.localStorage.getItem('tugbuddies:times-tables:v2:' + key) || '[]') as TableAttempt[]
    if (Array.isArray(saved)) groups.push(saved)
   } catch { /* keep the other sources */ }
  }
 }
 for (const a of groups.flat()) {
  if (!Number.isInteger(a.table) || a.table < 2 || a.table > 12 ||
      !Number.isInteger(a.multiplier) || a.multiplier < 1 || a.multiplier > 12 ||
      !Number.isFinite(a.at) || !Number.isFinite(a.ms)) continue
  result.set([a.at, a.table, a.multiplier, a.correct, Boolean(a.division), a.ms].join(':'), a)
 }
 return [...result.values()].sort((a,b) => a.at - b.at).slice(-1000)
}
