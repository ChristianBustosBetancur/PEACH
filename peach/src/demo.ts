import { S } from "./state";
import type { AffinityRequest, RecommendRequest, Movie, Result, AffinityData, AffinityEdge, Neighbor, Discovery, Metric } from "./types";
export const Demo = (()=>{
  const GEN=["Action","Adventure","Animation","Children","Comedy","Crime","Documentary",
    "Drama","Fantasy","Film-Noir","Horror","Musical","Mystery","Romance","Sci-Fi",
    "Thriller","War","Western"];
  const CAT: [string,string,number,number][]=[ // [title, genres, n_ratings, avg]
    ["The Shawshank Redemption (1994)","Crime|Drama",102929,4.4],
    ["The Godfather (1972)","Crime|Drama",66440,4.3],
    ["Pulp Fiction (1994)","Comedy|Crime|Drama|Thriller",98409,4.2],
    ["The Dark Knight (2008)","Action|Crime|Drama|Thriller",68392,4.2],
    ["Fight Club (1999)","Action|Crime|Drama|Thriller",72998,4.2],
    ["Forrest Gump (1994)","Comedy|Drama|Romance|War",100296,4.0],
    ["Inception (2010)","Action|Crime|Drama|Mystery|Sci-Fi|Thriller",64144,4.2],
    ["The Matrix (1999)","Action|Sci-Fi|Thriller",92093,4.2],
    ["Interstellar (2014)","Sci-Fi|Adventure|Drama",45210,4.1],
    ["Blade Runner (1982)","Action|Sci-Fi|Thriller",35786,4.1],
    ["Arrival (2016)","Sci-Fi",18290,4.0],
    ["2001: A Space Odyssey (1968)","Adventure|Drama|Sci-Fi",33264,3.9],
    ["Alien (1979)","Horror|Sci-Fi",40684,4.0],
    ["Star Wars: Episode IV - A New Hope (1977)","Action|Adventure|Sci-Fi",81815,4.1],
    ["Back to the Future (1985)","Adventure|Comedy|Sci-Fi",71379,4.0],
    ["Terminator 2: Judgment Day (1991)","Action|Sci-Fi",60411,3.9],
    ["Jurassic Park (1993)","Action|Adventure|Sci-Fi|Thriller",79672,3.7],
    ["The Silence of the Lambs (1991)","Crime|Horror|Thriller",87899,4.1],
    ["Se7en (1995)","Mystery|Thriller",79308,4.1],
    ["The Usual Suspects (1995)","Crime|Mystery|Thriller",62180,4.2],
    ["Memento (2000)","Mystery|Thriller",49135,4.1],
    ["Shutter Island (2010)","Drama|Mystery|Thriller",27469,3.9],
    ["The Prestige (2006)","Drama|Mystery|Sci-Fi|Thriller",33249,4.1],
    ["Knives Out (2019)","Comedy|Crime|Mystery",11342,3.9],
    ["Goodfellas (1990)","Crime|Drama",55954,4.2],
    ["The Departed (2006)","Crime|Drama|Thriller",39286,4.1],
    ["L.A. Confidential (1997)","Crime|Film-Noir|Mystery|Thriller",41326,4.1],
    ["Casablanca (1942)","Drama|Film-Noir|Romance",31095,4.2],
    ["Schindler's List (1993)","Drama|War",71516,4.2],
    ["Saving Private Ryan (1998)","Action|Drama|War",63889,4.1],
    ["La La Land (2016)","Comedy|Drama|Musical|Romance",16473,3.8],
    ["Whiplash (2014)","Drama|Musical",20263,4.2],
    ["Singin' in the Rain (1952)","Comedy|Musical|Romance",21260,4.0],
    ["Amélie (2001)","Comedy|Romance",45201,4.1],
    ["Eternal Sunshine of the Spotless Mind (2004)","Drama|Romance|Sci-Fi",39519,4.1],
    ["Her (2013)","Drama|Romance|Sci-Fi",17389,3.9],
    ["The Grand Budapest Hotel (2014)","Comedy|Drama",24824,3.9],
    ["The Big Lebowski (1998)","Comedy|Crime",46691,3.9],
    ["Monty Python and the Holy Grail (1975)","Adventure|Comedy|Fantasy",55465,4.1],
    ["Groundhog Day (1993)","Comedy|Fantasy|Romance",51946,3.9],
    ["Toy Story (1995)","Adventure|Animation|Children|Comedy|Fantasy",90646,3.9],
    ["Up (2009)","Adventure|Animation|Children|Drama",31766,4.0],
    ["WALL·E (2008)","Adventure|Animation|Children|Romance|Sci-Fi",34467,4.0],
    ["Spirited Away (2001)","Adventure|Animation|Fantasy",33948,4.2],
    ["Princess Mononoke (1997)","Action|Adventure|Animation|Drama|Fantasy",22135,4.2],
    ["The Lion King (1994)","Adventure|Animation|Children|Drama|Musical",63796,3.8],
    ["The Lord of the Rings: The Fellowship of the Ring (2001)","Adventure|Fantasy",78939,4.1],
    ["Pan's Labyrinth (2006)","Drama|Fantasy|Thriller",26543,4.0],
    ["The Princess Bride (1987)","Action|Adventure|Comedy|Fantasy|Romance",54534,4.1],
    ["Gladiator (2000)","Action|Adventure|Drama",59631,4.0],
    ["Mad Max: Fury Road (2015)","Action|Adventure|Sci-Fi|Thriller",22346,3.9],
    ["Die Hard (1988)","Action|Crime|Thriller",51949,3.9],
    ["Raiders of the Lost Ark (1981)","Action|Adventure",63505,4.1],
    ["Kill Bill: Vol. 1 (2003)","Action|Crime|Thriller",42449,3.9],
    ["The Shining (1980)","Horror",45934,4.0],
    ["Get Out (2017)","Horror|Mystery|Thriller",14883,3.9],
    ["Psycho (1960)","Crime|Horror",32063,4.1],
    ["The Sixth Sense (1999)","Drama|Horror|Mystery",60174,3.9],
    ["Free Solo (2018)","Documentary",3820,4.1],
    ["Bowling for Columbine (2002)","Documentary",24894,3.8],
    ["The Good, the Bad and the Ugly (1966)","Action|Adventure|Western",26907,4.2],
    ["Django Unchained (2012)","Action|Drama|Western",28421,4.0],
    ["The Truman Show (1998)","Comedy|Drama|Sci-Fi",52354,3.9],
    ["Good Will Hunting (1997)","Drama|Romance",51852,4.0],
    ["Parasite (2019)","Comedy|Drama",12946,4.2],
    ["12 Angry Men (1957)","Drama",22132,4.3],
    ["One Flew Over the Cuckoo's Nest (1975)","Drama",52832,4.2],
    ["Titanic (1997)","Drama|Romance",62416,3.4],
  ];
  const TAGR: Record<string,string[]>={ "Sci-Fi":["dystopia","space","future","thought-provoking"],
    "Thriller":["mystery","twist ending","suspense"],
    "Drama":["emotional","thought-provoking","based on a true story"],
    "Comedy":["funny","quirky"],"Horror":["atmospheric","creepy"],
    "Romance":["romance","bittersweet"],"Crime":["dark","morally ambiguous"],
    "Animation":["visually appealing","imaginative"],
    "Documentary":["informative","real events"],
    "Action":["action packed","adrenaline"] };
  // PRNG determinista
  function rng(seed: number){ let a=seed>>>0; return ()=>{ a|=0; a=(a+0x6D2B79F5)|0;
    let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296; }; }
  const K=12, r0=rng(50);
  const gdir=GEN.map(()=>{ const v=Array.from({length:K},()=>r0()*2-1);
    const n=Math.hypot(...v); return v.map(x=>x/n); });
  const movies=CAT.map((c,i)=>({movieId:i+1,title:c[0],genres:c[1],
    n_ratings:c[2],avg_rating:c[3]}));
  const Q=movies.map((m,i)=>{
    const gs=m.genres.split("|").filter(g=>GEN.includes(g));
    let v=Array(K).fill(0);
    gs.forEach(g=>{const d=gdir[GEN.indexOf(g)]; v=v.map((x,j)=>x+d[j]);});
    const n=Math.hypot(...v)||1;
    const mag=0.6*Math.log1p(m.n_ratings)/Math.log1p(105000)+0.4*m.avg_rating/5;
    const rr=rng(i+7);
    return v.map(x=>x/n*mag*3+(rr()*2-1)*0.05);
  });
  function solve(A: number[][],b: number[]){ // eliminación gaussiana con pivoteo parcial
    const n=b.length, M=A.map((row,i)=>[...row,b[i]]);
    for(let c=0;c<n;c++){
      let p=c; for(let r=c+1;r<n;r++) if(Math.abs(M[r][c])>Math.abs(M[p][c])) p=r;
      [M[c],M[p]]=[M[p],M[c]];
      for(let r=c+1;r<n;r++){ const f=M[r][c]/M[c][c];
        for(let j=c;j<=n;j++) M[r][j]-=f*M[c][j]; }
    }
    const x=Array(n).fill(0);
    for(let r=n-1;r>=0;r--){ let s=M[r][n];
      for(let j=r+1;j<n;j++) s-=M[r][j]*x[j]; x[r]=s/M[r][r]; }
    return x;
  }
  function ridge(ratings: Map<number,number>,lam: number){
    const ids=[...ratings.keys()].filter(id=>id>=1&&id<=movies.length);
    if(!ids.length) return null;
    const Qu=ids.map(id=>Q[id-1]), r=ids.map(id=>ratings.get(id)!);
    const A=Array.from({length:K},(_,i)=>Array.from({length:K},(_,j)=>{
      let s=0; for(let m=0;m<Qu.length;m++) s+=Qu[m][i]*Qu[m][j];
      return s+(i===j?lam:0); }));
    const b=Array.from({length:K},(_,i)=>{
      let s=0; for(let m=0;m<Qu.length;m++) s+=Qu[m][i]*r[m]; return s; });
    return solve(A,b);
  }
  const ARCH: [(g: Set<string>, t: Set<string>) => boolean,string,string][]=[
    [(g,t)=>g.has("Sci-Fi")&&["dystopia","space","future","thought-provoking"].some(x=>t.has(x)),
      "Explorador de Mundos Futuristas","Te atraen las historias de ciencia ficción, futuros posibles, tecnología, mundos alternativos y películas que dejan pensando."],
    [(g,t)=>g.has("Thriller")&&["mystery","twist ending","suspense"].some(x=>t.has(x)),
      "Detective de Tramas Oscuras","Te gustan las historias tensas, misteriosas y con giros inesperados. Disfrutas descubrir qué hay detrás de cada escena."],
    [(g,t)=>g.has("Drama")&&["emotional","thought-provoking","based on a true story"].some(x=>t.has(x)),
      "Analista Emocional","Conectas con historias humanas, profundas y emocionales. Te interesan las películas que exploran conflictos internos y decisiones difíciles."],
    [(g)=>g.has("Action")||g.has("Adventure"),
      "Fan de la Adrenalina","Prefieres películas dinámicas, intensas y llenas de movimiento. Te gustan las historias con riesgo, aventura y energía."],
    [(g)=>g.has("Comedy"),
      "Buscador de Risas","Te gustan las películas ligeras, divertidas y entretenidas. Para ti el cine también es una forma de pasarla bien y desconectarte."],
    [(g)=>g.has("Animation")||g.has("Children"),
      "Soñador Animado","Disfrutas mundos creativos, personajes expresivos e historias imaginativas. Tienes afinidad por películas visuales, emotivas y accesibles."],
    [(g)=>g.has("Romance"),
      "Romántico de Pantalla","Te interesan las historias centradas en vínculos, emociones y relaciones. Sueles conectar con películas sensibles y personales."],
    [(g)=>g.has("Horror"),
      "Cinéfilo de lo Oscuro","Te atraen las películas inquietantes, intensas y atmosféricas. Disfrutas el suspenso, el miedo y las historias incómodas."],
    [(g)=>g.has("Crime")||g.has("Film-Noir"),
      "Investigador del Lado Oculto","Te llaman la atención las historias de crimen, secretos, dilemas morales y personajes ambiguos."],
    [(g)=>g.has("Documentary"),
      "Curioso de la Realidad","Te interesa aprender del mundo real a través del cine. Buscas historias con contexto, información y reflexión."],
  ];
  function identity(body: RecommendRequest){
    const cnt: Record<string,number>={};
    for(const [mid,r] of Object.entries(body.ratings||{})){
      if(r>=4.0){ const m=movies[Number(mid)-1]; if(!m) continue;
        m.genres.split("|").forEach(g=>(TAGR[g]||[]).forEach(t=>{
          cnt[t]=(cnt[t]||0)+Math.max(1,Math.round(m.n_ratings/5000)); })); }
    }
    const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,10).map(e=>e[0]);
    const g=new Set(body.genres||[]), t=new Set(top);
    for(const [cond,id,desc] of ARCH) if(cond(g,t))
      return {name:body.name,identity:id,description:desc,
              favorite_genres:body.genres,top_tags:top};
    return {name:body.name,identity:"Explorador Cinéfilo",
      description:"Tus gustos combinan varios estilos, así que tienes un perfil abierto, diverso y dispuesto a descubrir nuevas historias.",
      favorite_genres:body.genres,top_tags:top};
  }
  /* ---- mapa de afinidades en demo: mismo contrato que /api/affinity-graph ----
     Población sintética fija (no depende de las notas del usuario), perfiles
     deterministas y ratings observados; se etiquetan SIEMPRE como demo.      */
  const DEMO_USERS=200;
  let DU: ReturnType<typeof buildDemoUsers> | null=null;                                  // se construye al primer uso
  interface DemoUser { row: number; userId: number; p: number[]; counts: number; pos: {col:number; rating:number}[] }
  function buildDemoUsers(){
    const r=rng(20240517), n=movies.length, out: DemoUser[]=[];
    for(let u=0;u<DEMO_USERS;u++){
      const seeds: number[]=[]; while(seeds.length<3) {
        const s=Math.floor(r()*n); if(!seeds.includes(s)) seeds.push(s); }
      const p=Array.from({length:K},(_,j)=>
        seeds.reduce((a,s)=>a+Q[s][j],0)/seeds.length+(r()*2-1)*0.12);
      const nSeen=18+Math.floor(r()*42), seen=new Set<number>();
      while(seen.size<nSeen) seen.add(Math.floor(r()*n));
      const idx=[...seen], sc=idx.map(i=>Q[i].reduce((a,x,j)=>a+x*p[j],0));
      const lo=Math.min(...sc), hi=Math.max(...sc), sp=(hi-lo)||1;
      const pos: DemoUser["pos"]=[];
      idx.forEach((i,t)=>{
        const base=0.5+4.5*(sc[t]-lo)/sp+(r()*2-1)*0.45;
        const rt=Math.min(5,Math.max(0.5,Math.round(base*2)/2));
        if(rt>=4.0) pos.push({col:i,rating:rt});
      });
      pos.sort((a,b)=>a.col-b.col);
      out.push({row:u,userId:900001+u,p,counts:idx.length,pos});
    }
    const varj=Array.from({length:K},(_,j)=>{
      const m=out.reduce((a,u)=>a+u.p[j],0)/out.length;
      return out.reduce((a,u)=>a+(u.p[j]-m)**2,0)/out.length;
    });
    return {users:out,varj};
  }
  const SKIPG=["(no genres listed)","IMAX"];
  const gsOf=(col: number)=>movies[col].genres.split("|").filter(g=>!SKIPG.includes(g));
  function tasteProfile(pairs: [number,number][]){          // pairs: [[col, rating], ...]
    const w: Record<string,number>={};
    pairs.forEach(([col,r])=>{
      const gs=gsOf(col), val=r-3.0;
      if(!gs.length||val<=0) return;
      gs.forEach(g=>w[g]=(w[g]||0)+val/gs.length);
    });
    const tot=Object.values(w).reduce((a,b)=>a+b,0);
    if(tot<=0) return [];
    return Object.entries(w).sort((a,b)=>(b[1]-a[1])||a[0].localeCompare(b[0]))
      .map(([g,v])=>({genre:g,weight:+(100*v/tot).toFixed(1)}));
  }
  const alphaOf=(v: number,metric: Metric)=>metric==="mahalanobis_diag"
    ? 1/(1+Math.max(0,v)) : Math.max(v,0);
  function affinityGraph(body: AffinityRequest): AffinityData {
    const population=DU??=buildDemoUsers();
    const MINR=5;
    const rmap=new Map(Object.entries(body.ratings||{}).map(([k2,v])=>[+k2,v]))
      ;[...rmap.keys()].forEach(id=>{ if(!(id>=1&&id<=movies.length)) rmap.delete(id); });
    if(rmap.size<MINR) throw new Error(
      `El mapa de afinidades necesita al menos ${MINR} películas calificadas `+
      `(tienes ${rmap.size}).`);
    const roll=(body.roll||[]).filter(m=>m.movieId>=1&&m.movieId<=movies.length).slice(0,10);
    if(!roll.length) throw new Error("El rollo activo no trae películas válidas.");
    const metric=body.metric||"cosine";
    const p=ridge(rmap,body.lambda_reg??0.1);
    if(!p) throw new Error("No se pudo estimar el perfil latente.");
    const dot=(a: number[],b: number[])=>a.reduce((s,x,i)=>s+x*b[i],0);
    const pn=Math.hypot(...p)||1;
    const value=(u: DemoUser)=>metric==="mahalanobis_diag"
      ? Math.sqrt(u.p.reduce((s,x,j)=>s+(x-p[j])**2/(population.varj[j]+1e-9),0))
      : dot(u.p,p)/((Math.hypot(...u.p)||1)*pn);
    let found;
    const known=body.neighbor_ids.flatMap(id=>population.users.find(u=>u.userId===id) ?? []);
    if(known.length===5&&known.every(Boolean)) found=known;
    else{
      const scored=population.users.map(u=>({u,v:value(u)}));
      scored.sort((a,b)=>metric==="mahalanobis_diag"?a.v-b.v:b.v-a.v);
      found=scored.slice(0,5).map(o=>o.u);
    }
    const rollCols=new Set(roll.map(m=>m.movieId-1));
    const ratedCols=new Set([...rmap.keys()].map(id=>id-1));
    const likedCols=[...rmap.entries()].filter(([,v])=>v>=4.0).map(([id])=>id-1);
    const nrm=(v: number[])=>{const n2=Math.hypot(...v)||1;return v.map(x=>x/n2);};
    const topList=(body.top||[]).length?body.top
      :(body.top_ids||[]).map((id,i)=>({movieId:id,rank:i+1,afinidad_relativa:null}));
    const topRank=new Map(topList.map(t=>[t.movieId,t.rank]));
    let userTaste=tasteProfile(likedCols.map(c=>[c,rmap.get(c+1)!]));
    let tasteSrc="positive_ratings";
    if(!userTaste.length){          // respaldo: géneros del top-30 por afinidad
      userTaste=tasteProfile((topList.length?topList:roll).map(t=>
        [t.movieId-1,3.0+((t.afinidad_relativa??50)/100)]));
      tasteSrc="top_recommendations";
    }
    const userTopG=userTaste.slice(0,5).map(t=>t.genre);
    const movies_out=roll.map(m=>{
      const col=m.movieId-1, q=Q[col], qn=nrm(q);
      const sims=likedCols.filter(c=>c!==col)
        .map(c=>({c,sim:dot(nrm(Q[c]),qn)}))
        .filter(o=>o.sim>0).sort((a,b)=>b.sim-a.sim).slice(0,3)
        .map(o=>({movieId:o.c+1,title:movies[o.c].title,
          sim:+o.sim.toFixed(3),your_rating:rmap.get(o.c+1)!}));
      const mm=movies[col];
      return {movieId:m.movieId,title:mm.title,genres:mm.genres,
        n_ratings:mm.n_ratings,avg_rating:mm.avg_rating,rank:m.rank,
        afinidad_relativa:m.afinidad_relativa??null,
        score:+dot(q,p).toFixed(2),similar_known:sims,
        taste_matches:gsOf(col).filter(g=>userTopG.includes(g))
          .map(g=>({genre:g,user_weight:userTaste.find(t=>t.genre===g)!.weight}))};
    });
    const topIds=new Set(body.top_ids||[]);
    const users: (Neighbor & {_pos?: DemoUser["pos"]})[]=[],edges: AffinityEdge[]=[];
    found.forEach((u,i)=>{
      const v=value(u), uid=u.userId, id="u:"+uid;
      const matches=u.pos.filter(o=>likedCols.includes(o.col)).slice(0,8)
        .map(o=>({movieId:o.col+1,title:movies[o.col].title,
          your_rating:rmap.get(o.col+1)!,their_rating:o.rating}));
      const rollLikes=u.pos.filter(o=>rollCols.has(o.col))
        .map(o=>({movieId:o.col+1,title:movies[o.col].title,rating:o.rating}));
      rollLikes.forEach(o=>edges.push({type:"neighbor-movie",source:id,
        target:"m:"+o.movieId,rating:o.rating}));
      const lnr=u.pos.filter(o=>!ratedCols.has(o.col))
        .sort((a,b)=>(b.rating-a.rating)||
          (movies[b.col].n_ratings-movies[a.col].n_ratings)||
          (a.col-b.col)).slice(0,5)
        .map(o=>({movieId:o.col+1,title:movies[o.col].title,
          genres:movies[o.col].genres,rating:o.rating,
          in_top:topIds.has(o.col+1)}));
      const rollIds=new Set(movies_out.map(x=>x.movieId));
      users.push({id,userId:uid,label:`Usuario demo #${i+1}`,neighbor_rank:i+1,
        metric_value:+v.toFixed(4),rating_counts:u.counts,n_positive:u.pos.length,
        matches,roll_likes:rollLikes,liked_not_rated:lnr,
        taste_profile:tasteProfile(u.pos.map(o=>[o.col,o.rating])),
        shared_positive_movies:matches.slice(0,5).map(x=>({...x,
          genres:movies[x.movieId-1].genres,in_roll:rollIds.has(x.movieId)})),
        roll_positive_movies:rollLikes.map(x=>{
          const rm=movies_out.find(mm=>mm.movieId===x.movieId)!;
          return {...x,rank:rm.rank,afinidad_relativa:rm.afinidad_relativa,
            genres:rm.genres};}),
        unseen_positive_movies:lnr.map(x=>({...x,
          avg_rating:movies[x.movieId-1].avg_rating,
          n_ratings:movies[x.movieId-1].n_ratings,
          top30_rank:topRank.get(x.movieId)??null})),
        supported_recommendations:u.pos.filter(o=>topRank.has(o.col+1))
          .map(o=>({movieId:o.col+1,title:movies[o.col].title,
            genres:movies[o.col].genres,rating:o.rating,
            top30_rank:topRank.get(o.col+1)!}))
          .sort((a,b)=>a.top30_rank-b.top30_rank).slice(0,5),
        _pos:u.pos});
      edges.push({type:"user-neighbor",source:"me",target:id,
        metric_value:+v.toFixed(4),neighbor_rank:i+1,rating_counts:u.counts});
    });
    movies_out.forEach(m=>edges.push({type:"user-movie",source:"me",
      target:"m:"+m.movieId,
      weight:m.afinidad_relativa!=null?+(m.afinidad_relativa/100).toFixed(4):null}));
    // descubrimientos sociales: mismas fórmulas que el backend
    const al=users.map(u=>alphaOf(u.metric_value,metric));
    const aSum=al.reduce((a,b)=>a+b,0)||1;
    const cand=new Map<number,{support:number;ratings:number[];supporters:Discovery["supporters"]}>();
    users.forEach((u,i)=>{
      const an=al[i]/aSum;
      u._pos!.forEach(o=>{
        if(ratedCols.has(o.col)) return;
        const d=cand.get(o.col)||{support:0,ratings:[],supporters:[]};
        d.support+=an*((o.rating-3.0)/2.0);
        d.ratings.push(o.rating);
        d.supporters.push({userId:u.userId,label:u.label,id:u.id,
          neighbor_rank:u.neighbor_rank,rating:o.rating});
        cand.set(o.col,d);
      });
      delete u._pos;
    });
    const social=[...cand.entries()].map(([col,d])=>({col,d,
      score:+dot(Q[col],p).toFixed(2)}))
      .sort((a,b)=>(b.d.ratings.length-a.d.ratings.length)||
        (b.d.support-a.d.support)||(b.score-a.score)||
        (movies[b.col].n_ratings-movies[a.col].n_ratings)||(a.col-b.col))
      .slice(0,10).map(({col,d,score})=>({
        movieId:col+1,title:movies[col].title,genres:movies[col].genres,
        avg_rating:movies[col].avg_rating,n_ratings:movies[col].n_ratings,
        support_count:d.ratings.length,support_score:+d.support.toFixed(4),
        neighbor_avg_rating:+(d.ratings.reduce((a,b)=>a+b,0)/d.ratings.length).toFixed(2),
        supporters:d.supporters.sort((a,b)=>a.neighbor_rank-b.neighbor_rank),
        user_score:score,top30_rank:topRank.get(col+1)??null}));
    return {
      current_user:{id:"me",name:body.name||"",label:body.name||"Tú",
        n_ratings:rmap.size,k:K,lambda_reg:body.lambda_reg??0.1,
        roll_index:body.roll_index??0,
        taste_profile:userTaste,taste_profile_source:tasteSrc},
      similar_users:users,movies:movies_out,edges,metric,
      metric_label:metric==="mahalanobis_diag"
        ? "Distancia Mahalanobis diagonal":"Similitud coseno",
      metric_better:metric==="mahalanobis_diag"?"lower":"higher",
      social_discoveries:social,
      neighbors_reused:found===known,mock:true,
      n_nodes:1+users.length+movies_out.length,
    };
  }
  let shuffled: Movie[] | null=null;
  return {
    config:()=>({genres:GEN,k:K,n_movies:movies.length,max_genres:5,
      page_size:10,max_rounds:3,mock:true}),
    onboarding(offset: number){
      if(!shuffled){ const rr=rng(S.seed);
        shuffled=[...movies].sort(()=>rr()-0.5); }
      return {movies:shuffled.slice(offset,offset+10),offset,
        total:shuffled.length,has_more:offset+10<shuffled.length};
    },
    recommend(body: RecommendRequest): Result {
      let recs: Movie[]=[];
      if(body.mode==="svd"){
        const rmap=new Map(Object.entries(body.ratings).map(([k,v])=>[+k,v]));
        const p=ridge(rmap,body.lambda_reg??0.1);
        if(p){
          const scored=movies.map((m,i)=>({m,s:Q[i].reduce((a,x,j)=>a+x*p[j],0)}))
            .filter(o=>!rmap.has(o.m.movieId)).sort((a,b)=>b.s-a.s);
          const mx=scored[0].s, mn=scored[scored.length-1].s, sp=(mx-mn)||1;
          recs=scored.slice(0,body.n_recommendations??30).map(o=>({...o.m,
            score:+o.s.toFixed(2),
            afinidad_relativa:+((100*(o.s-mn)/sp).toFixed(1))}));
        }
      }else if(body.mode==="genres"){
        const pool=new Map<number,Movie>();
        body.genres.forEach(g=>movies.filter(m=>m.genres.split("|").includes(g))
          .sort((a,b)=>b.n_ratings-a.n_ratings).slice(0,20)
          .forEach(m=>pool.set(m.movieId,m)));
        recs=[...pool.values()].sort((a,b)=>
          (b.avg_rating-a.avg_rating)||(b.n_ratings-a.n_ratings))
          .slice(0,body.n_recommendations??30).map(m=>({...m}));
      }else{
        const pop=movies.filter(m=>m.n_ratings>=1000);
        const byN=[...pop].sort((a,b)=>a.n_ratings-b.n_ratings);
        const byA=[...pop].sort((a,b)=>a.avg_rating-b.avg_rating);
        const rkN=new Map(byN.map((m,i)=>[m.movieId,(i+1)/byN.length]));
        const rkA=new Map(byA.map((m,i)=>[m.movieId,(i+1)/byA.length]));
        recs=[...pop].map(m=>({...m,
          score:+(0.7*rkN.get(m.movieId)!+0.3*rkA.get(m.movieId)!).toFixed(2)}))
          .sort((a,b)=>b.score-a.score).slice(0,body.n_recommendations??30);
      }
      return {identity:identity(body),recommendations:recs,
        meta:{mode:body.mode,k:K,lambda_reg:0.1,n_total:recs.length}};
    },
    affinityGraph,
  };
})();
