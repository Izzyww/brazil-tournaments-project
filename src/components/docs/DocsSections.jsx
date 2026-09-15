// Documentation content for the admin-only /docs page. Each section is a
// { id, group, title, body } object rendered by src/pages/Docs.jsx. Helpers
// below keep the prose compact and consistent.

const P = ({ children }) => <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{children}</p>;
const H = ({ children }) => <h3 className="mt-5 text-base font-heading font-bold text-foreground">{children}</h3>;
const C = ({ children }) => <code className="rounded-[2px] bg-secondary px-1.5 py-0.5 font-mono text-[12px] text-foreground">{children}</code>;
const UL = ({ children }) => <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">{children}</ul>;
const LI = ({ children }) => <li className="leading-relaxed">{children}</li>;
const Callout = ({ children }) => (
  <div className="mt-4 rounded-[2px] border border-primary/30 bg-primary/5 p-3 text-sm text-foreground">{children}</div>
);

export const DOCS_SECTIONS = [
  {
    id: "overview",
    group: "Visão Geral",
    title: "Visão Geral",
    body: (
      <>
        <P>Hub da equipe de osu! World Cup do Brasil: histórico, rosters, mídia, tryouts, mappool, agendamento de lobbies e notícias — com uma Central de Comando (admin) para a equipe gerenciar tudo.</P>
        <H>Stack</H>
        <UL>
          <LI><C>React + Vite + Tailwind CSS</C> no front-end (SPA, uma única página com rotas client-side).</LI>
          <LI><C>Base44 BaaS</C> no back-end: entidades (banco de dados), funções serverless e auth.</LI>
          <LI><C>osu! API v2</C> via OAuth para login, busca de beatmaps, perfis e matches multiplayer.</LI>
        </UL>
        <H>Estrutura de pastas</H>
        <UL>
          <LI><C>src/pages/</C> — páginas, uma por rota.</LI>
          <LI><C>src/components/</C> — componentes reutilizáveis e de seção.</LI>
          <LI><C>src/lib/</C> — contextos, helpers e dados estáticos.</LI>
          <LI><C>base44/entities/</C> — esquemas das entidades (JSON).</LI>
          <LI><C>base44/functions/</C> — funções serverless (<C>entry.ts</C> cada).</LI>
          <LI><C>base44/shared/</C> — lógica compartilhada entre funções.</LI>
        </UL>
        <Callout>Ponto de entrada: <C>src/main.jsx</C> monta o app; <C>src/App.jsx</C> define rotas, providers e os gates de acesso.</Callout>
      </>
    ),
  },
  {
    id: "architecture",
    group: "Visão Geral",
    title: "Arquitetura & Fluxo",
    body: (
      <>
        <P>O app é uma SPA. <C>src/App.jsx</C> envolve tudo em providers (<C>AuthProvider</C>, <C>QueryClientProvider</C>, <C>Router</C>, <C>OsuAuthProvider</C>, <C>SiteSettingsProvider</C>) e renderiza <C>AuthenticatedApp</C>, que decide o que mostrar com base na sessão osu! e nas configurações do site.</P>
        <H>Ordem dos gates em AuthenticatedApp</H>
        <UL>
          <LI>1. Loading (auth + settings públicos) → spinner.</LI>
          <LI>2. Callback do osu! (<C>/signup?code=</C>) → deixa passar para a Signup processar.</LI>
          <LI>3. Modo manutenção → <C>MaintenanceScreen</C> (staff pode acessar <C>/admin</C>).</LI>
          <LI>4. Sem sessão → <C>LoginGate</C> (exige login osu!).</LI>
          <LI>5. Sem bandeira BR → <C>NotBrazilianGate</C> (staff bypass).</LI>
          <LI>6. Renderiza <C>&lt;Routes&gt;</C> com as páginas.</LI>
        </UL>
        <P>Os dados vêm das entidades via <C>base44.entities.&lt;Name&gt;</C> no cliente (leitura pública) e das funções serverless para escritas admin (que rodam como service role, bypassando RLS).</P>
      </>
    ),
  },
  {
    id: "theming",
    group: "Fundamentos",
    title: "Tema & Design System",
    body: (
      <>
        <P>Design tokens em <C>src/index.css</C> (variáveis CSS em <C>:root</C> e <C>.dark</C>), mapeados para classes Tailwind em <C>tailwind.config.js</C>.</P>
        <UL>
          <LI><C>--font-heading</C> / <C>--font-display</C>: <strong>Unbounded</strong> (títulos/valores de impacto).</LI>
          <LI><C>--font-body</C>: <strong>Plus Jakarta Sans</strong> (texto corrido).</LI>
          <LI>Cores: <C>primary</C> (amarelo), <C>accent</C> (verde), <C>destructive</C>, <C>muted</C> etc. — sempre via classes (<C>bg-primary</C>), nunca hex direto.</LI>
          <LI><C>borderRadius</C> global = <strong>2px</strong> (visual denso/afiado). Avatares e pills usam <C>rounded-full</C>.</LI>
          <LI>Scrollbar customizada e animações <C>animate-float</C> / <C>animate-pulse-ring</C> definidas em <C>index.css</C>.</LI>
        </UL>
        <Callout>Para mudar o tema: edite os valores em <C>src/index.css</C> (ambos <C>:root</C> e <C>.dark</C>). As classes no JSX não precisam mudar.</Callout>
      </>
    ),
  },
  {
    id: "auth",
    group: "Fundamentos",
    title: "Autenticação & osu! OAuth",
    body: (
      <>
        <P>Login é 100% via osu! OAuth (não há auth por email/senha própria). O fluxo:</P>
        <UL>
          <LI><C>src/lib/osuAuth.jsx</C> — contexto <C>OsuAuthProvider</C>: consulta a identidade no servidor; credenciais ficam em cookie HttpOnly protegido e permissões são revalidadas no backend, expõe <C>beginOsu()</C>, <C>logout()</C>.</LI>
          <LI><C>beginOsu()</C> chama a função <C>osu_auth</C> (action <C>authorize</C>) → recebe a URL de autorização do osu! → redireciona.</LI>
          <LI>O osu! volta para <C>/signup?code=...</C>. A página <C>Signup.jsx</C> chama <C>osu_auth</C> (action <C>callback</C>) que troca o code por um token, chama <C>/me</C>, monta a sessão e (se <C>createSignup</C>) cria/atualiza um <C>TryoutSignup</C>.</LI>
          <LI>A sessão contém <C>access_token</C>, <C>osu_user_id</C>, <C>username</C>, <C>avatar_url</C>, <C>country_code</C>, <C>isAdmin</C>, <C>roles</C>, <C>isStaff</C>.</LI>
        </UL>
        <H>Onde mexer</H>
        <UL>
          <LI>OAuth client/secrets: <C>OSU_CLIENT_ID</C> / <C>OSU_CLIENT_SECRET</C> (Settings → Environment Variables).</LI>
          <LI>Lógica server-side do OAuth: <C>base44/functions/osu_auth/entry.ts</C>.</LI>
          <LI>Super-admin fixo: array <C>ADMIN_OSU_IDS</C> dentro de <C>osu_auth</C> e <C>admin_api</C>.</LI>
        </UL>
      </>
    ),
  },
  {
    id: "access",
    group: "Fundamentos",
    title: "Controle de Acesso & Manutenção",
    body: (
      <>
        <P>Os gates visuais ficam em <C>src/components/AccessGates.jsx</C>:</P>
        <UL>
          <LI><C>LoginGate</C> — sem sessão: botão "Entrar com osu!".</LI>
          <LI><C>NotBrazilianGate</C> — logado mas sem bandeira BR (staff bypass).</LI>
          <LI><C>MaintenanceScreen</C> — site em manutenção (header permanece visível; <C>/admin</C> acessível para staff).</LI>
        </UL>
        <P>Configurações globais em <C>SiteSettings</C> (entidade), consumidas via <C>src/lib/siteSettings.jsx</C> (<C>SiteSettingsProvider</C>): <C>maintenance</C> e <C>tryouts_closed</C>. Lidas no boot em <C>AuthenticatedApp</C>.</P>
        <Callout>Toggle de manutenção/tryouts: Admin → Início (<C>src/components/admin/AdminHome.jsx</C> → action <C>setSettings</C>).</Callout>
      </>
    ),
  },
  {
    id: "entities",
    group: "Fundamentos",
    title: "Entidades (Banco de Dados)",
    body: (
      <>
        <P>Toda entidade é um JSON em <C>base44/entities/&lt;Name&gt;.jsonc</C> com <C>rls</C> (Row-Level Security). Regras padrão: leitura pública; escrita apenas <C>role: admin</C> (service role bypassa nas funções). Built-ins: <C>id</C>, <C>created_date</C>, <C>updated_date</C>, <C>created_by_id</C>.</P>
        <UL>
          <LI><C>TryoutSignup</C> — inscrição de tryout (perfil osu! + status/hearted).</LI>
          <LI><C>TournamentYear</C> — edição de OWC (ano, placement, banner, roster, descrição, destaque).</LI>
          <LI><C>RosterPlayer</C> — jogador de um roster (ano, edition, username, avatar, ranks, reserve).</LI>
          <LI><C>EditionMatch</C> — partida de uma edição (round, opponent, scores, mp_id).</LI>
          <LI><C>RoundVideo</C> — vídeo YouTube por round/edição.</LI>
          <LI><C>PlayerCommentary</C> — quote/comentário de um jogador.</LI>
          <LI><C>NewsPost</C> — notícia (título, corpo, imagem, categoria, data).</LI>
          <LI><C>TryoutYear</C> — dados importados das tryouts de um ano (kind: skillset/score/custom).</LI>
          <LI><C>Mappool</C> — uma pool (tournament, status draft/released, visible, config de skillsets/slots/mods/staff).</LI>
          <LI><C>PoolMap</C> — mapa de uma pool (slot, skillset, mod, beatmap_id, cover, SRs, weights).</LI>
          <LI><C>Schedule</C> — semana do cronograma (mappool_ids, dates, letters, published).</LI>
          <LI><C>ScheduleLobby</C> — lobby agendado (data/hora, referee, players, both_pools, published).</LI>
          <LI><C>LobbyScore</C> — score individual por lobby/mapa (admin-only).</LI>
          <LI><C>AdminUser</C> — membro da equipe (osu_user_id, roles[]).</LI>
          <LI><C>SiteSettings</C> — toggles globais (maintenance, tryouts_closed).</LI>
        </UL>
        <Callout>Para mudar o schema de uma entidade: edite o <C>.jsonc</C> inteiro (find_replace não funciona em JSON). RLS vai em <C>"rls"</C>.</Callout>
      </>
    ),
  },
  {
    id: "page-home",
    group: "Páginas Públicas",
    title: "Início (Home)",
    body: (
      <>
        <P>Rota <C>/</C> — <C>src/pages/Home.jsx</C>. Composição simples: <C>Navbar</C> + <C>Hero</C> + <C>CtaCards</C> + <C>Footer</C>.</P>
        <UL>
          <LI><C>src/components/Hero.jsx</C> — hero com elementos flutuantes e CTAs.</LI>
          <LI><C>src/components/CtaCards.jsx</C> — cards de atalho (tryouts, mappool, histórico...).</LI>
        </UL>
      </>
    ),
  },
  {
    id: "page-history",
    group: "Páginas Públicas",
    title: "Histórico & YearDetail",
    body: (
      <>
        <P><C>/history</C> — <C>src/pages/History.jsx</C>: edição em destaque (hero), grid de momentos, timeline das edições e resumo de aparições. Mistura dados estáticos (<C>owcEditions.js</C>) com <C>TournamentYear</C> e <C>RosterPlayer</C>.</P>
        <P><C>/history/:editionId</C> — <C>src/pages/YearDetail.jsx</C>: página da edição com roster, <strong>Partidas</strong> (matches), mídia e comentários.</P>
        <UL>
          <LI>Roster: <C>RosterPlayer</C> filtrado por edition → <C>RosterCard</C>.</LI>
          <LI>Partidas: <C>EditionMatch</C> agrupado por round → <C>src/components/history/EditionMatchCard.jsx</C> (bandeira via flagcdn, score, link MP).</LI>
          <LI>Vídeos: <C>RoundVideo</C> → <C>MomentsGrid</C>.</LI>
          <LI>Comentários: <C>PlayerCommentary</C>.</LI>
          <LI>Painel admin (inline, só staff): <C>src/components/history/YearAdminPanel.jsx</C>.</LI>
        </UL>
        <Callout>Ordem das rodadas: <C>ROUND_ORDER</C> no topo de <C>YearDetail.jsx</C>. A seção Partidas vem depois do roster.</Callout>
      </>
    ),
  },
  {
    id: "page-rosters",
    group: "Páginas Públicas",
    title: "Rosters",
    body: (
      <>
        <P><C>/rosters</C> — <C>src/pages/Rosters.jsx</C>: grid de edições (banner ou card), drill-in para o roster de um ano. Agrega <C>RosterPlayer</C> + <C>TournamentYear</C>.</P>
        <UL>
          <LI>Sort "melhor colocação" usa <C>STANDING_RANK</C> de <C>owcEditions.js</C>.</LI>
          <LI>Cards: <C>src/components/RosterCard.jsx</C>, <C>RosterBanner.jsx</C>, <C>RosterWallCard.jsx</C>.</LI>
        </UL>
      </>
    ),
  },
  {
    id: "page-news",
    group: "Páginas Públicas",
    title: "Notícias",
    body: (
      <>
        <P><C>/news</C> — <C>src/pages/News.jsx</C>: lista de <C>NewsPost</C> com sidebar de categorias. Cards em <C>src/components/news/NewsCard.jsx</C>, filtros em <C>NewsSidebar.jsx</C>.</P>
      </>
    ),
  },
  {
    id: "page-results",
    group: "Páginas Públicas",
    title: "Resultados / Tryouts",
    body: (
      <>
        <P><C>/results</C> — <C>src/pages/Results.jsx</C>: navegação por ano entre os <C>TryoutYear</C>. O <C>kind</C> decide o que aparece:</P>
        <UL>
          <LI><C>skillset</C> — grids por skillset, mapas, players, leaderboards.</LI>
          <LI><C>score</C> — leaderboard + média.</LI>
          <LI><C>custom</C> — visualização por pontos.</LI>
        </UL>
        <P>Sub-componentes em <C>src/components/results/</C>: <C>OverallGrid</C>, <C>MapBreakdown</C>, <C>SkillsetRankings</C>, <C>SkillsetResults</C>, <C>ScoreLeaderboard</C>, <C>PlayersList</C>, <C>CustomResults</C>, <C>MapDistribution</C>, <C>TryoutRegistrants</C>.</P>
      </>
    ),
  },
  {
    id: "page-mappool",
    group: "Páginas Públicas",
    title: "Mappool (público)",
    body: (
      <>
        <P><C>/mappool</C> — <C>src/pages/Mappool.jsx</C>: mostra as pools <C>released</C> e <C>visible</C>. Tabela de mapas em <C>src/components/mappool/MappoolTable.jsx</C>. Uma pool só aparece publicamente se <C>visible=true</C> (além de released).</P>
      </>
    ),
  },
  {
    id: "page-schedule",
    group: "Páginas Públicas",
    title: "Agendamento (público)",
    body: (
      <>
        <P><C>/schedule</C> e <C>/schedule/:scheduleId</C> — <C>src/pages/Schedule.jsx</C>: lista semanas publicadas e, ao abrir uma, os lobbies com horário/lotação. Jogadores logados entram/saem de lobbies.</P>
        <UL>
          <LI>Signup em lobbies: action <C>lobbySignup</C> em <C>admin_api</C> (qualquer osu! autenticado).</LI>
          <LI>Indicador "cover all pools" se adapta ao total de pools publicadas.</LI>
          <LI>Card de lobby: <C>src/components/schedule/LobbyCard.jsx</C>.</LI>
        </UL>
      </>
    ),
  },
  {
    id: "page-signup",
    group: "Páginas Públicas",
    title: "Signup (OAuth callback)",
    body: (
      <>
        <P><C>/signup</C> — <C>src/pages/Signup.jsx</C>: processa o callback do osu! OAuth (action <C>callback</C>), salva a sessão e confirma a inscrição nas tryouts (cria <C>TryoutSignup</C>). Inclui confete no sucesso via <C>src/components/PopButton.jsx</C>.</P>
      </>
    ),
  },
  {
    id: "admin",
    group: "Admin (Central de Comando)",
    title: "Central de Comando & RBAC",
    body: (
      <>
        <P><C>/admin</C> — <C>src/pages/Admin.jsx</C>: sidebar com abas agrupadas. Acesso por cargo: <C>TABS</C> declara <C>roles</C> por aba; o "admin" vê tudo.</P>
        <UL>
          <LI>Cargos: <C>admin</C> (total), <C>news</C> (notícias), <C>pooler</C> (mappool, sem cálculo/agenda), <C>ref</C> (agendamento).</LI>
          <LI>Roles do usuário: <C>AdminUser.roles[]</C> + super-admin fixo.</LI>
          <LI><C>api(action, payload)</C> chama <C>base44.functions.invoke("admin_api", ...)</C> passando <C>access_token</C>.</LI>
          <LI>Gate: <C>staffPing</C> confirma a sessão antes de renderizar.</LI>
        </UL>
        <Callout>Abas: Início, Usuários, Mappool &amp; Resultados (studio), Notícias, Rosters, Tryouts.</Callout>
      </>
    ),
  },
  {
    id: "studio",
    group: "Admin (Central de Comando)",
    title: "Mappool Studio (PoolWorkspace)",
    body: (
      <>
        <P>Aba "Mappool & Resultados" — <C>src/components/admin/AdminTryoutStudio.jsx</C> filtra sub-features por cargo e renderiza <C>AdminMappool</C>, <C>AdminPoolCalc</C> e <C>AdminSchedule</C>.</P>
        <P>O workspace de pools fica em <C>src/components/admin/pool/PoolWorkspace.jsx</C> com três áreas:</P>
        <UL>
          <LI><C>SuggestionsSheet</C> — caixa de sugestões (busca/add de beatmaps via <C>BeatmapSearch</C>/<C>BeatmapPicker</C>).</LI>
          <LI><C>MasterPool</C> / <C>Assembly</C> — montagem dos slots (drag-and-drop, atribui slot/skillset/mod/weights).</LI>
          <LI><C>ConfigSheet</C> — skillsets, contagem de slots, mods, staff, playtesters, release/visible, excluir.</LI>
        </UL>
        <P>Busca de beatmap chama a função <C>osu_api</C> (action <C>beatmap</C>) que usa o app token para obter SR mod-adjusted. Constantes de skillsets/mods em <C>src/lib/poolConstants.js</C>; defaults em <C>poolDefaults.js</C>.</P>
      </>
    ),
  },
  {
    id: "poolcalc",
    group: "Admin (Central de Comando)",
    title: "Cálculo de Ranking",
    body: (
      <>
        <P>Botão de cálculo no AdminPoolCalc chama a função <C>pool_recalc</C>: dado um <C>osu_match_id</C>, baixa a match (via <C>osuApi.getMatch</C>), roda <C>calculateResults</C> e (opcional) publica em um <C>TryoutYear</C>.</P>
        <P>A matemática está em <C>base44/shared/ranking.ts</C>:</P>
        <UL>
          <LI>Por mapa: z-score do score → clamp <C>[-3, 3]</C> → quantil da arcsine (beta.inv(0.5,0.5) = sin²(πp/2)).</LI>
          <LI>Impacto multiplicado pelos <C>weights</C> do mapa por skillset → acumula por player/skillset/total.</LI>
          <LI>Resultados com sd=0 (todos empatados) → impacto neutro 0.5.</LI>
        </UL>
        <Callout>Scores individuais ficam em <C>LobbyScore</C> (admin pode desabilitar um score com <C>enabled=false</C>).</Callout>
      </>
    ),
  },
  {
    id: "schedule-admin",
    group: "Admin (Central de Comando)",
    title: "Agendamento Admin",
    body: (
      <>
        <P><C>src/components/admin/AdminSchedule.jsx</C> cria semanas e lobbies. A action <C>createScheduleFull</C> cria a <C>Schedule</C> e gera automaticamente os lobbies para cada data escolhida, das 12:00 às 22:00 (passo de 2h), com IDs <C>&lt;letra&gt;&lt;n&gt;</C> (A1..A6 no dia 1, B1..B6 no dia 2...). Lobbies "both_pools" cobrem duas pools em uma sessão.</P>
        <Callout>Letras configuráveis em <C>letters</C> (day1, day2, custom). Publicar a semana libera as contagens de jogadores.</Callout>
      </>
    ),
  },
  {
    id: "staff",
    group: "Admin (Central de Comando)",
    title: "Equipe (Staff)",
    body: (
      <>
        <P>Aba Usuários — <C>src/components/admin/AdminUsers.jsx</C>: adiciona membros por osu! user id ou username e alterna cargos.</P>
        <UL>
          <LI>Add: action <C>addStaff</C> → <C>fetchOsuUser</C> (em <C>admin_api</C>) usa o <strong>app token</strong> (client_credentials, scope <C>public</C>) para buscar qualquer perfil — independente do scope do admin.</LI>
          <LI>Update/remove: <C>updateStaff</C> / <C>removeStaff</C>.</LI>
          <LI>O super-admin (id 15225729) sempre tem acesso total, mesmo fora da lista.</LI>
        </UL>
      </>
    ),
  },
  {
    id: "content-admin",
    group: "Admin (Central de Comando)",
    title: "Notícias / Rosters / Tryouts (admin)",
    body: (
      <>
        <UL>
          <LI><C>src/components/admin/AdminNews.jsx</C> — CRUD de <C>NewsPost</C> (editor rich-text).</LI>
          <LI><C>src/components/admin/AdminRosters.jsx</C> — edições (<C>TournamentYear</C>) e jogadores (<C>RosterPlayer</C>); add por osu! id via <C>addRosterByOsuId</C>.</LI>
          <LI><C>src/components/admin/AdminTryouts.jsx</C> + <C>AdminTryoutYears.jsx</C> — gerencia <C>TryoutYear</C> e candidatos (<C>TryoutSignup</C>).</LI>
          <LI><C>src/components/admin/StandingBuilder.jsx</C> — helper de colocação.</LI>
          <LI>Upload de imagens: <C>src/components/admin/ImageDropInput.jsx</C> (usa <C>UploadFile</C>).</LI>
        </UL>
      </>
    ),
  },
  {
    id: "backend-adminapi",
    group: "Backend & Dados",
    title: "Função: admin_api",
    body: (
      <>
        <P><C>base44/functions/admin_api/entry.ts</C> — o coração do admin. Um único handler com <C>action</C> no body. Verifica staff via osu! <C>/me</C> + <C>AdminUser</C>; cada action exige um cargo (<C>ROLE_FOR_ACTION</C>; admin satisfaz tudo). Escritas rodam como <C>svc</C> (service role) para bypassar RLS.</P>
        <H>Grupos de actions</H>
        <UL>
          <LI>Settings: <C>getSettings</C>, <C>setSettings</C>.</LI>
          <LI>News: <C>listNews/createNews/updateNews/deleteNews</C>.</LI>
          <LI>Editions: <C>listEditions/createEdition/updateEdition/deleteEdition/upsertEdition/setFeaturedEdition</C>.</LI>
          <LI>Rosters: <C>listRosters/addRoster/addRosterByOsuId/removeRoster</C>.</LI>
          <LI>Mídia: <C>listRoundVideos/saveRoundVideo/deleteRoundVideo</C>, <C>listCommentary/saveCommentary/deleteCommentary</C>, <C>listMatches/saveMatch/deleteMatch</C>.</LI>
          <LI>Tryouts: <C>listApplicants/deleteApplicant/setApplicantStatus/toggleHeart</C>.</LI>
          <LI>Pools: <C>createPool/updatePool/deletePool</C>, <C>createPoolMap/updatePoolMap/deletePoolMap</C>.</LI>
          <LI>Schedule: <C>createLobby/updateLobby/deleteLobby</C>, <C>createSchedule/updateSchedule/deleteSchedule/createScheduleFull</C>.</LI>
          <LI>Staff: <C>listStaff/addStaff/updateStaff/removeStaff/staffPing</C>.</LI>
          <LI>Público: <C>lobbySignup</C> (qualquer osu! autenticado — antes do gate de staff).</LI>
        </UL>
      </>
    ),
  },
  {
    id: "backend-osuapi",
    group: "Backend & Dados",
    title: "Função: osu_api",
    body: (
      <>
        <P><C>base44/functions/osu_api/entry.ts</C> — proxy para o mappool manager. Admin-only (id em <C>ADMIN_OSU_IDS</C>). Actions: <C>beatmap</C> (beatmap + attributes mod-adjusted) e <C>match</C> (match multiplayer com scores). Reusa <C>getAppToken</C>, <C>getBeatmap</C>, <C>getMatch</C> de <C>base44/shared/osuApi.ts</C>.</P>
      </>
    ),
  },
  {
    id: "backend-osuauth",
    group: "Backend & Dados",
    title: "Função: osu_auth",
    body: (
      <>
        <P><C>base44/functions/osu_auth/entry.ts</C> — OAuth osu!. Actions: <C>authorize</C> (monta URL de autorização, scope <C>identify</C>) e <C>callback</C> (troca code por token, chama <C>/me</C>, monta roles via <C>AdminUser</C>, opcionalmente cria <C>TryoutSignup</C>). Retorna a sessão com <C>access_token</C>.</P>
      </>
    ),
  },
  {
    id: "backend-poolrecalc",
    group: "Backend & Dados",
    title: "Função: pool_recalc",
    body: (
      <>
        <P><C>base44/functions/pool_recalc/entry.ts</C> — recálculo de ranking de um lobby: <C>getMatch</C> → <C>calculateResults</C> (de <C>ranking.ts</C>) → persiste <C>LobbyScore</C>s e (opcional) publica em <C>TryoutYear</C>. Admin-only.</P>
      </>
    ),
  },
  {
    id: "backend-tryouts",
    group: "Backend & Dados",
    title: "Funções: tryouts_2025_*",
    body: (
      <>
        <P><C>base44/functions/tryouts_2025_maps/entry.ts</C> e <C>tryouts_2025_skillsets/entry.ts</C> — importadores específicos que populam um <C>TryoutYear</C> de 2025 (kind skillset) a partir das planilhas-fonte. Lógica de parsing/CSV em <C>src/lib/csv.js</C> e <C>src/lib/tryouts2025.js</C>.</P>
      </>
    ),
  },
  {
    id: "shared",
    group: "Backend & Dados",
    title: "Módulos Compartilhados",
    body: (
      <>
        <UL>
          <LI><C>base44/shared/osuApi.ts</C> — <C>getAppToken</C> (client_credentials), <C>getBeatmap</C> (attrs modded), <C>getMatch</C> (events/scores paginados).</LI>
          <LI><C>base44/shared/ranking.ts</C> — <C>calculateResults</C> e <C>mapDistribution</C> (z-score + arcsine).</LI>
        </UL>
        <H>libs de front-end</H>
        <UL>
          <LI><C>src/lib/owcEditions.js</C> — edições, standings, aliases de jogadores, helpers de identidade/aparições.</LI>
          <LI><C>src/lib/owcStandings.js</C> — dados de colocação.</LI>
          <LI><C>src/lib/poolConstants.js</C> — skillsets, mods, <C>computeModdedAttrs</C>, <C>resolveModdedAttrs</C>, formatters.</LI>
          <LI><C>src/lib/poolDefaults.js</C> — config default de pool.</LI>
          <LI><C>src/lib/tryouts2025.js</C> — dados estáticos das tryouts 2025.</LI>
          <LI><C>src/lib/csv.js</C> — parser de CSV.</LI>
          <LI><C>src/lib/osuAuth.jsx</C> / <C>siteSettings.jsx</C> / <C>AuthContext.jsx</C> — contextos.</LI>
          <LI><C>src/lib/utils.js</C> — <C>cn</C> e utilidades.</LI>
        </UL>
      </>
    ),
  },
  {
    id: "wiki-import",
    group: "Backend & Dados",
    title: "Importação do wiki OWC (Partidas)",
    body: (
      <>
        <P>Os <C>EditionMatch</C> (seção Partidas das páginas de edição) são preenchidos a partir do markdown do <C>ppy/osu-wiki</C> em <C>wiki/Tournaments/OWC/&lt;year&gt;/en.md</C>. O parser lê a seção <C>## Match results</C>, extrai as linhas com <C>::{"{ flag=XX }"}::</C> e link <C>community/matches/&lt;id&gt;</C>, e filtra as que envolvem o Brasil (<C>flag=BR</C>).</P>
        <Callout>A importação é feita pelo builder (execução pontual via SDK service-role: deleta os <C>EditionMatch</C> do ano e recria em lote). Não há função persistida — rode novamente quando uma edição for atualizada no wiki.</Callout>
      </>
    ),
  },
  {
    id: "conventions",
    group: "Referência",
    title: "Convenções de Código",
    body: (
      <>
        <UL>
          <LI><strong>ESM only</strong>: sem <C>require</C>/<C>module.exports</C> no front-end.</LI>
          <LI>Imports sempre com alias <C>@/</C> (<C>@/components/...</C>, <C>@/lib/...</C>).</LI>
          <LI><C>cn</C> vem de <C>@/lib/utils</C>; <C>createPageUrl</C> de <C>@/utils</C>.</LI>
          <LI>Cada componente shadcn é importado do seu próprio arquivo (<C>@/components/ui/button</C> etc.).</LI>
          <LI>Classes Tailwind sempre literais (não <C>{"bg-${cor}-500"}</C>) — o purge remove dinâmicas.</LI>
          <LI>Imagens de conteúdo (hosts base44/wixstatic) usam <C>&lt;Image /&gt;</C> de <C>@/components/ui/image</C>.</LI>
          <LI>Ícones: apenas <C>lucide-react</C> (importar só os que existem; aliasar se colidir com nome local).</LI>
          <LI>Entidades: schema JSON completo no <C>.jsonc</C> (sem find_replace em JSON).</LI>
          <LI>Componentes pequenos e focados; uma página/componente por arquivo.</LI>
        </UL>
      </>
    ),
  },
  {
    id: "where-to-edit",
    group: "Referência",
    title: "Onde mexer (índice rápido)",
    body: (
      <>
        <UL>
          <LI>Nova página: crie em <C>src/pages/</C>, adicione <C>Route</C> em <C>src/App.jsx</C>.</LI>
          <LI>Nova entidade: <C>base44/entities/&lt;Name&gt;.jsonc</C> + use <C>base44.entities.&lt;Name&gt;</C>.</LI>
          <LI>Nova action admin: adicione em <C>admin_api/entry.ts</C> (declare o cargo em <C>ROLE_FOR_ACTION</C>).</LI>
          <LI>Nova função serverless: <C>base44/functions/&lt;name&gt;/entry.ts</C>; lógica compartilhada em <C>base44/shared/</C>.</LI>
          <LI>Tema/cores/fontes: <C>src/index.css</C> (e <C>tailwind.config.js</C> se novo token).</LI>
          <LI>Navbar/footer: <C>src/components/Navbar.jsx</C> / <C>Footer.jsx</C>.</LI>
          <LI>Gate de acesso/manutenção: <C>AccessGates.jsx</C> + <C>SiteSettings</C>.</LI>
          <LI>Adicionar admin: array <C>ADMIN_OSU_IDS</C> em <C>osu_auth</C> e <C>admin_api</C>, ou via aba Usuários.</LI>
        </UL>
      </>
    ),
  },
];