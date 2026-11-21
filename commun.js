/* La Chaîne des Quiz — module commun (compte + menu), partagé par l'accueil, le quiz et l'Arcade.
   Chargé après https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2 ; si Supabase est absent (hors ligne),
   le menu s'affiche quand même et les jeux restent jouables. */
(function(){
  const SB_URL = "https://mkykmlqjdremyosylbci.supabase.co";
  const SB_KEY = "sb_publishable_6EQqbYggbiJ8ZtuYVurpbQ_Rf4eXZh-";
  const HUB = "https://tokenforgefan.github.io/chaine-des-quiz/";
  const GAMES_FALLBACK = [
    {id:"quiz-blockchain", title:"Quiz à niveaux", icon:"⛓", url:"https://tokenforgefan.github.io/quiz-blockchain/", theme:"Blockchain et actifs numériques"},
    {id:"arcade-blockchain", title:"Arcade-Blockchain", icon:"🎮", url:"https://tokenforgefan.github.io/Arcade-blockchain/", theme:"Blockchain et actifs numériques"}
  ];
  const sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY,
    {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}}) : null;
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

  const CSS = `
  .cdq-nav{--n-bg:#fbfcfc;--n-ink:#14201e;--n-mut:#5a6866;--n-line:#cdd6d4;--n-acc:#b9770e;--n-acc-ink:#fff;
    position:sticky;top:0;z-index:50;background:var(--n-bg);border-bottom:1px solid var(--n-line);
    font:15px/1.3 system-ui,-apple-system,Roboto,"Segoe UI",sans-serif;color:var(--n-ink)}
  @media (prefers-color-scheme:dark){.cdq-nav{--n-bg:#172221;--n-ink:#e4ecea;--n-mut:#93a3a0;--n-line:#2b3b39;--n-acc:#e2a23b;--n-acc-ink:#1a1206}}
  .cdq-in{max-width:960px;margin:0 auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap;
    padding:8px max(12px,env(safe-area-inset-left,0px));padding-top:max(8px,env(safe-area-inset-top,0px))}
  .cdq-brand{font-weight:800;color:var(--n-ink);text-decoration:none;margin-right:auto;white-space:nowrap}
  .cdq-brand b{color:var(--n-acc)}
  .cdq-nav a.cdq-l,.cdq-nav button.cdq-l{font:inherit;color:var(--n-ink);background:transparent;border:1px solid transparent;
    border-radius:8px;padding:6px 10px;text-decoration:none;cursor:pointer;white-space:nowrap}
  .cdq-nav .cdq-l:hover{border-color:var(--n-line)}
  .cdq-nav .cdq-l.on{border-color:var(--n-acc);color:var(--n-acc);font-weight:700}
  .cdq-nav .cdq-cta{background:var(--n-acc);color:var(--n-acc-ink)!important;font-weight:700}
  .cdq-dd{position:relative}
  .cdq-menu{position:absolute;right:0;top:calc(100% + 6px);min-width:260px;background:var(--n-bg);border:1px solid var(--n-line);
    border-radius:10px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,.15);display:none}
  .cdq-dd.open .cdq-menu{display:block}
  .cdq-menu small{display:block;color:var(--n-mut);font-size:.72rem;text-transform:uppercase;letter-spacing:.06em;padding:8px 10px 4px}
  .cdq-menu a{display:block;padding:9px 10px;border-radius:8px;color:var(--n-ink);text-decoration:none}
  .cdq-menu a:hover{background:rgba(127,127,127,.12)}
  @media (max-width:520px){.cdq-brand{width:100%;margin-bottom:2px}}`;

  async function menu(active){
    if(!document.getElementById("cdq-css")){
      const st = document.createElement("style"); st.id = "cdq-css"; st.textContent = CSS; document.head.appendChild(st);
    }
    let nav = document.querySelector(".cdq-nav");
    if(!nav){ nav = document.createElement("nav"); nav.className = "cdq-nav"; nav.setAttribute("aria-label","Menu principal"); document.body.prepend(nav); }
    const draw = (u, list) => {
      const byTheme = {};
      list.forEach(g => (byTheme[g.theme||""] = byTheme[g.theme||""] || []).push(g));
      nav.innerHTML = `<div class="cdq-in">
        <a class="cdq-brand" href="${HUB}">⛓ La Chaîne <b>des Quiz</b></a>
        <a class="cdq-l ${active==="accueil"?"on":""}" href="${HUB}">Accueil</a>
        <span class="cdq-dd"><button class="cdq-l ${active==="quiz"||active==="arcade"?"on":""}" aria-haspopup="true" aria-expanded="false">Thèmes ▾</button>
          <span class="cdq-menu" role="menu">${Object.entries(byTheme).map(([t,gs]) =>
            `<small>${esc(t)}</small>${gs.map(g => `<a role="menuitem" href="${esc(g.url)}">${esc(g.icon||"")} ${esc(g.title)}</a>`).join("")}`).join("")}</span></span>
        <a class="cdq-l ${active==="classement"?"on":""}" href="${HUB}#classement">🏆 Classement</a>
        ${u && u.pseudo
          ? `<a class="cdq-l ${active==="compte"?"on":""}" href="${HUB}#compte">👤 ${esc(u.pseudo)}</a>`
          : `<a class="cdq-l cdq-cta" href="${loginUrl()}">Se connecter</a>`}
      </div>`;
      const dd = nav.querySelector(".cdq-dd"), bt = dd.querySelector("button");
      bt.onclick = e => { e.stopPropagation(); const o = dd.classList.toggle("open"); bt.setAttribute("aria-expanded", o); };
      document.addEventListener("click", () => { dd.classList.remove("open"); bt.setAttribute("aria-expanded", "false"); });
    };
    draw(null, GAMES_FALLBACK);
    if(sb){ const [u, list] = await Promise.all([me(), games()]); draw(u, list); }
  }

  window.CDQ = { sb, me, menu, games, esc, HUB, loginUrl };
})();
