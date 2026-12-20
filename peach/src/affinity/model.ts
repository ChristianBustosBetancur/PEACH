import type { AffinityData, AffinityEdge, GraphNode } from "../types";
export const AF = {
  CX:520, CY:400, R_USR:164, R_MOV:318,
  nodes: new Map<string, GraphNode>(),
  edges: [] as {el: SVGElement, type: AffinityEdge["type"], a: string, b: string}[],
  data: null as AffinityData | null,
};
export function afData(): AffinityData {
  if (!AF.data) throw new Error("El mapa todavía no tiene datos");
  return AF.data;
}
export const afCut=(t: string,n: number)=>{const s=t.replace(/\s*\(\d{4}\)\s*$/,"");
  return s.length>n?s.slice(0,n-1)+"…":s;};
export const afYear=(t: string)=>{const m=/\((\d{4})\)\s*$/.exec(t);return m?m[1]:"";};
