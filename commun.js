/* La Chaîne des Quiz — module commun (compte + menu), partagé par l'accueil, le quiz et l'Arcade.
   Chargé après https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2 ; si Supabase est absent (hors ligne),
   le menu s'affiche quand même et les jeux restent jouables. */
(function(){
  const SB_URL = "https://mkykmlqjdremyosylbci.supabase.co";
  const SB_KEY = "sb_publishable_6EQqbYggbiJ8ZtuYVurpbQ_Rf4eXZh-";
  const HUB = "https://tokenforgefan.github.io/chaine-des-quiz/";
  const GAMES_FALLBACK = [
    {id:"quiz-blockchain", kind:"quiz", title:"Quiz à niveaux", icon:"⛓", url:"https://tokenforgefan.github.io/quiz-blockchain/", theme:"Blockchain et actifs numériques"},
    {id:"arcade-blockchain", kind:"arcade", title:"Arcade-Blockchain", icon:"🎮", url:"https://tokenforgefan.github.io/Arcade-blockchain/", theme:"Blockchain et actifs numériques"},
    {id:"quiz-ia", kind:"quiz", title:"Quiz à niveaux · IA", icon:"🧠", url:"https://tokenforgefan.github.io/quiz-blockchain/ia.html", theme:"Intelligence artificielle"},
    {id:"arcade-ia", kind:"arcade", title:"Arcade-IA", icon:"🎮", url:"https://tokenforgefan.github.io/Arcade-blockchain/ia.html", theme:"Intelligence artificielle"}
  ];
  // Délai maximum pour chaque appel à Supabase : si la base ne répond pas (projet en pause, réseau lent),
  // l'appel échoue au bout de 6 s et les pages affichent leur version de secours au lieu de rester bloquées.
  // 15 s par essai, et un 2e essai automatique : une base qui se réveille met souvent 10 à 20 s à répondre.
  const TIMEOUT_MS = 15000;
  let sbDown = false;
  function oneFetch(url, opts){
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    if(opts.signal) opts.signal.addEventListener("abort", () => ctl.abort());
    return fetch(url, {...opts, signal: ctl.signal}).finally(() => clearTimeout(t));
  }
  function timedFetch(url, opts = {}){
    return oneFetch(url, opts)
      .catch(e => { if(opts.signal && opts.signal.aborted) throw e;
                    return new Promise(r => setTimeout(r, 1500)).then(() => oneFetch(url, opts)); })
      .then(r => { sbDown = false; return r; }, e => { sbDown = true; throw e; });
  }
  const sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY,
    {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true},
     global:{fetch: timedFetch}}) : null;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  let mePromise = null;
  function me(force){
    if(!sb) return Promise.resolve(null);
    if(!mePromise || force) mePromise = (async () => {
      try{
        const {data:{session}} = await sb.auth.getSession();
        if(!session) return null;
        const u = session.user;
        const {data} = await sb.from("profiles").select("pseudo").eq("id", u.id).maybeSingle();
        return {id:u.id, email:u.email, pseudo:data && data.pseudo};
      }catch(e){ return null; }
    })();
    return mePromise;
  }
  let gamesCache = null;
  async function games(){
    if(gamesCache) return gamesCache;
    try{
      const [{data:g},{data:t}] = await Promise.all([
        sb.from("games").select("*").order("ord"), sb.from("themes").select("*").order("ord")]);
      if(g && g.length){ gamesCache = g.map(x => ({...x, theme:(t.find(y=>y.id===x.theme_id)||{}).title})); return gamesCache; }
    }catch(e){}
    return gamesCache = GAMES_FALLBACK;
  }
  const loginUrl = () => HUB + "#connexion?retour=" + encodeURIComponent(location.href.split("#")[0]);

  const IMG = HUB + "img/";
  const ICO = {
    home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.2 12 4l9 7.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    grid:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>',
    user:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2"/><path d="M3.8 21c.6-4.4 4-7 8.2-7s7.6 2.6 8.2 7z"/></svg>'};
  const CSS = `
  .cdq-nav{--n-bg:rgba(255,255,255,.86);--n-ink:#14123b;--n-mut:#5c5a7a;--n-line:#e6e1fb;--n-acc:#5b3df5;--n-acc-ink:#fff;--n-or:#ff9214;
    position:sticky;top:0;z-index:50;background:var(--n-bg);-webkit-backdrop-filter:saturate(1.4) blur(14px);backdrop-filter:saturate(1.4) blur(14px);
    border-bottom:1px solid var(--n-line);box-shadow:0 6px 24px -18px rgba(60,40,180,.45);
    font:600 15px/1.3 "Plus Jakarta Sans",system-ui,-apple-system,Roboto,"Segoe UI",sans-serif;color:var(--n-ink)}
  @media (prefers-color-scheme:dark){.cdq-nav{--n-bg:rgba(22,19,44,.86);--n-ink:#ece9ff;--n-mut:#a7a3c9;--n-line:#2d2850;--n-acc:#7c63ff;--n-acc-ink:#fff;--n-or:#ffad4d}}
  .cdq-in{max-width:1160px;margin:0 auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap;
    padding:10px max(16px,env(safe-area-inset-left,0px));padding-top:max(10px,env(safe-area-inset-top,0px))}
  .cdq-brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.12rem;letter-spacing:-.02em;color:var(--n-ink);text-decoration:none;margin-right:auto;white-space:nowrap}
  .cdq-brand img{width:38px;height:38px}
  .cdq-brand b{color:var(--n-or);font-weight:800}
  .cdq-links{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-right:auto}
  .cdq-nav .cdq-l{display:inline-flex;align-items:center;gap:7px;font:inherit;color:var(--n-ink);background:transparent;border:0;
    border-radius:999px;padding:9px 16px;text-decoration:none;cursor:pointer;white-space:nowrap;transition:background .15s}
  .cdq-nav .cdq-l svg{width:18px;height:18px;fill:var(--n-acc)}
  .cdq-nav .cdq-l .em{font-size:17px;line-height:1}
  .cdq-nav .cdq-l:hover{background:rgba(91,61,245,.09)}
  .cdq-nav .cdq-l.on{background:var(--n-acc);color:var(--n-acc-ink);box-shadow:0 6px 16px -6px rgba(91,61,245,.7)}
  .cdq-nav .cdq-l.on svg{fill:#fff}
  .cdq-nav .cdq-cta{background:var(--n-or);color:#fff!important;box-shadow:0 6px 16px -6px rgba(255,146,20,.7)}
  .cdq-nav .cdq-cta svg{fill:#fff}
  .cdq-dd{position:relative}
  .cdq-car{width:0;height:0;border:5px solid transparent;border-top-color:currentColor;margin-top:5px}
  .cdq-menu{position:absolute;left:0;top:calc(100% + 8px);min-width:270px;background:var(--n-bg);border:1px solid var(--n-line);
    -webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-radius:16px;padding:8px;box-shadow:0 18px 40px -12px rgba(40,20,140,.35);display:none}
  .cdq-dd.open .cdq-menu{display:block}
  .cdq-menu small{display:block;color:var(--n-mut);font-size:.72rem;text-transform:uppercase;letter-spacing:.08em;padding:8px 10px 4px}
  .cdq-menu a{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;color:var(--n-ink);text-decoration:none}
  .cdq-menu a img{width:26px;height:26px}
  .cdq-menu a:hover{background:rgba(91,61,245,.09)}
  @media (max-width:760px){.cdq-brand{width:100%;justify-content:center;margin:0 0 4px}.cdq-links{margin:0 auto;justify-content:center}.cdq-nav .cdq-l{padding:8px 11px}}
  @media (max-width:420px){.cdq-nav .cdq-l .lbl{display:none}.cdq-nav .cdq-l{padding:9px 12px}}`;

  async function menu(active){
    if(!document.getElementById("cdq-css")){
      const st = document.createElement("style"); st.id = "cdq-css"; st.textContent = CSS; document.head.appendChild(st);
      if(!document.getElementById("cdq-font")){ const l = document.createElement("link"); l.id = "cdq-font"; l.rel = "stylesheet";
        l.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"; document.head.appendChild(l); }
    }
    let nav = document.querySelector(".cdq-nav");
    if(!nav){ nav = document.createElement("nav"); nav.className = "cdq-nav"; nav.setAttribute("aria-label","Menu principal"); document.body.prepend(nav); }
    const draw = (u, list) => {
      const byTheme = {};
      list.forEach(g => (byTheme[g.theme||""] = byTheme[g.theme||""] || []).push(g));
      const gi = g => g.kind === "arcade" ? "manette" : "graphique";
      nav.innerHTML = `<div class="cdq-in">
        <a class="cdq-brand" href="${HUB}"><img src="${IMG}cerveau.png" alt="">La Chaîne <b>des Quiz</b></a>
        <div class="cdq-links">
        <a class="cdq-l ${active==="accueil"?"on":""}" href="${HUB}">${ICO.home}<span class="lbl">Accueil</span></a>
        <span class="cdq-dd"><button class="cdq-l ${active==="quiz"||active==="arcade"?"on":""}" aria-haspopup="true" aria-expanded="false">${ICO.grid}<span class="lbl">Thèmes</span><i class="cdq-car"></i></button>
          <span class="cdq-menu" role="menu">${Object.entries(byTheme).map(([t,gs]) =>
            `<small>${esc(t)}</small>${gs.map(g => `<a role="menuitem" href="${esc(g.url)}"><img src="${IMG}${gi(g)}.png" alt="">${esc(g.title)}</a>`).join("")}`).join("")}</span></span>
        <a class="cdq-l ${active==="classement"?"on":""}" href="${HUB}#classement"><span class="em">🏆</span><span class="lbl">Classement</span></a>
        ${u && u.pseudo
          ? `<a class="cdq-l ${active==="compte"?"on":""}" href="${HUB}#compte">${ICO.user}<span class="lbl">${esc(u.pseudo)}</span></a>`
          : `<a class="cdq-l cdq-cta" href="${loginUrl()}">${ICO.user}<span class="lbl">Se connecter</span></a>`}
        </div>
      </div>`;
      const dd = nav.querySelector(".cdq-dd"), bt = dd.querySelector("button");
      bt.onclick = e => { e.stopPropagation(); const o = dd.classList.toggle("open"); bt.setAttribute("aria-expanded", o); };
      document.addEventListener("click", () => { dd.classList.remove("open"); bt.setAttribute("aria-expanded", "false"); });
    };
    draw(null, GAMES_FALLBACK);
    if(sb){ const [u, list] = await Promise.all([me(), games()]); draw(u, list); }
  }

  window.CDQ = { sb, isDown: () => sbDown, me, menu, games, esc, HUB, IMG, loginUrl };
})();
