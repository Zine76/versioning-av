/* SAVQonnect Versioning Demo
   Static HTML/CSS/JS - no backend calls. Simulates core flows:
   - Registry filtering
   - Release details (changelog, targets, deployments)
   - LIST CTRL modal
   - Comments thread
   - Podio notes idempotence
   - Theme toggle
*/
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

const state = {
  theme: localStorage.getItem("sq_theme") || "dark",
  selectedProgramId: "p1",
  selectedVersionId: "v7",
  podioPosted: new Set(), // key: `${versionId}:${roomCode}`
  comments: [],
};

const demo = {
  features: [
    {k:"Releases GitHub-like", d:"Versioning auto v1…vN, prev_version_id, status draft/released."},
    {k:"Changelog officiel", d:"Écrit par l’intégrateur; verrouillé après publication."},
    {k:"Commentaires terrain", d:"Thread séparé, lié optionnellement à une salle."},
    {k:"Déploiements live", d:"Cartographie version → contrôleurs → salles avec statuts."},
    {k:"MinIO (S3) presign", d:"Upload/download direct via URLs présignées (zéro streaming Go)."},
    {k:"Compatibilité modèles", d:"Déclaratif par version (ex: NV-32H only)."},
    {k:"Podio idempotent", d:"Une note par (version, salle), pas de spam."},
    {k:"Copilot (optionnel)", d:"Recherche/summary read-only sur releases & déploiements."},
  ],
  roles: [
    {name:"viewer", desc:"Lecture seule sur programmes, versions, déploiements, artefacts."},
    {name:"commenter", desc:"viewer + peut publier/éditer/supprimer ses commentaires."},
    {name:"release_editor", desc:"commenter + crée programmes & versions DRAFT + édite changelog en DRAFT."},
    {name:"release_manager", desc:"contrôle complet: publish release, deploy map, notes Podio, modération."},
  ],
  perms: [
    {a:"Voir registre / releases", b:"Tous les rôles (viewer+)."},
    {a:"Télécharger un artefact", b:"viewer+ (selon politiques). Download via URL présignée (S3)."},
    {a:"Créer une version (draft)", b:"release_editor+."},
    {a:"Éditer changelog", b:"release_editor+ uniquement si status=draft. Après publication: readonly."},
    {a:"Publier une release", b:"release_manager+ : transition draft → released et verrouillage changelog."},
    {a:"Publier commentaires", b:"commenter+ (édition/suppression limitée à l’auteur; modération manager)."},
    {a:"Définir déploiements", b:"release_manager+ (ou politique spécifique)."},
    {a:"Publier notes Podio", b:"release_manager+ ; idempotence par (version, salle)."},
  ],
  data: {
    programs: [
      {
        id:"p1",
        name:"Distribution AV — Core NV-32H",
        vendor:"qsys",
        type:"qsys_core",
        description:"Programme Q-SYS compilé pour la distribution AV (matrice, endpoints, routage).",
        latestVersion:"v7",
        latestVersionId:"v7",
        controllersCount: 12,
        statuses:{ok:9, mismatch:2, offline:1, unknown:0},
      },
      {
        id:"p2",
        name:"Contrôle Salle — RTI Main Logic",
        vendor:"rti",
        type:"rti_processor",
        description:"Logique RTI (scénarios, macros, routines de salle).",
        latestVersion:"v3",
        latestVersionId:"v3",
        controllersCount: 6,
        statuses:{ok:4, mismatch:0, offline:1, unknown:1},
      },
      {
        id:"p3",
        name:"Audio Classroom — Q-SYS TCC2 Profiles",
        vendor:"qsys",
        type:"qsys_core",
        description:"Profils audio et règles de mixage pour classes (TCC2, AEC, gains).",
        latestVersion:"v12",
        latestVersionId:"v12",
        controllersCount: 9,
        statuses:{ok:8, mismatch:0, offline:0, unknown:1},
      },
    ],
    versions: {
      v7: {
        id:"v7",
        programId:"p1",
        title:"Distribution AV — Core NV-32H",
        status:"draft",
        createdAt:"2026-01-31 14:08",
        createdBy:"Intégrateur AV",
        versionSeq:7,
        prev:"v6",
        changelog:[
          "Ajout du routage HDMI 2 vers sorties 3/4 (nouvelle matrice).",
          "Correction d’un edge-case sur la reprise après reboot (NV-32H).",
          "Amélioration du monitoring: tags plus stables pour Prometheus.",
        ],
        targets:["Q-SYS Core NV-32H", "Q-SYS Core 110f (testé)"],
        artifact:{name:"nv32h_distav_v7.bin", size:"18.4 MB", sha256:"7c3f…9a2b", storage:"minio://savqonnect-artifacts/programs/p1/versions/v7/nv32h_distav_v7.bin"},
        rooms:[
          {code:"A-1825", building:"A", controllers:[
            {name:"QSYS-CORE-A-1825", ip:"10.42.18.25", model:"NV-32H", status:"ok"},
            {name:"DSP-A-1825", ip:"10.42.18.26", model:"NV-32H", status:"ok"},
          ]},
          {code:"DS-2505", building:"DS", controllers:[
            {name:"QSYS-CORE-DS-2505", ip:"10.44.25.05", model:"NV-32H", status:"mismatch"},
          ]},
          {code:"C-R250", building:"C", controllers:[
            {name:"QSYS-CORE-C-R250", ip:"10.41.02.50", model:"NV-32H", status:"offline"},
          ]},
          {code:"J-3140", building:"J", controllers:[
            {name:"QSYS-CORE-J-3140", ip:"10.46.31.40", model:"NV-32H", status:"ok"},
          ]},
        ],
      },
      v3: {
        id:"v3",
        programId:"p2",
        title:"Contrôle Salle — RTI Main Logic",
        status:"released",
        createdAt:"2026-01-19 09:22",
        createdBy:"Intégrateur AV",
        versionSeq:3,
        prev:"v2",
        changelog:[
          "Ajout mode économie d’énergie (extinction auto) avec exceptions prof.",
          "Fix: double-trigger sur scénario 'Présentation' (délais).",
        ],
        targets:["RTI XP-8v", "RTI XP-6"],
        artifact:{name:"rti_mainlogic_v3.rti", size:"4.1 MB", sha256:"a1d0…c9ef", storage:"minio://savqonnect-artifacts/programs/p2/versions/v3/rti_mainlogic_v3.rti"},
        rooms:[
          {code:"A-1200", building:"A", controllers:[{name:"RTI-A-1200", ip:"10.42.12.00", model:"XP-8v", status:"ok"}]},
          {code:"DS-1110", building:"DS", controllers:[{name:"RTI-DS-1110", ip:"10.44.11.10", model:"XP-8v", status:"unknown"}]},
        ],
      },
      v12: {
        id:"v12",
        programId:"p3",
        title:"Audio Classroom — Q-SYS TCC2 Profiles",
        status:"released",
        createdAt:"2026-01-05 16:41",
        createdBy:"Intégrateur AV",
        versionSeq:12,
        prev:"v11",
        changelog:[
          "Nouveau preset AEC pour salles grandes (moins de pumping).",
          "Réglages LED TCC2 plus lisibles (mute state).",
          "Alignement des noms de tags (observabilité).",
        ],
        targets:["Q-SYS Core 110f", "Q-SYS Core 8 Flex"],
        artifact:{name:"qsys_audio_profiles_v12.qsys", size:"9.8 MB", sha256:"0f12…bb91", storage:"minio://savqonnect-artifacts/programs/p3/versions/v12/qsys_audio_profiles_v12.qsys"},
        rooms:[
          {code:"A-3300", building:"A", controllers:[{name:"QSYS-A-3300", ip:"10.42.33.00", model:"Core 110f", status:"ok"}]},
          {code:"A-3310", building:"A", controllers:[{name:"QSYS-A-3310", ip:"10.42.33.10", model:"Core 110f", status:"ok"}]},
        ],
      },
    }
  }
};

function initTheme(){
  document.documentElement.dataset.theme = state.theme;
  localStorage.setItem("sq_theme", state.theme);
}

function fmtStatusBadge(k, v){
  if(v===0) return "";
  return `<span class="badge ${k}">${k}: ${v}</span>`;
}

function renderFeatures(){
  const el = $("#featuresChips");
  el.innerHTML = demo.features.map(f => `<span class="chip"><strong>${f.k}</strong> — ${f.d}</span>`).join("");
}

function computeKPIs(){
  const programs = demo.data.programs.length;
  const versions = Object.keys(demo.data.versions).length;
  let controllers = 0;
  const roomSet = new Set();
  for(const v of Object.values(demo.data.versions)){
    for(const r of v.rooms){
      roomSet.add(r.code);
      controllers += r.controllers.length;
    }
  }
  return {programs, versions, controllers, rooms: roomSet.size};
}

function renderKPIs(){
  const k = computeKPIs();
  $$("[data-kpi]").forEach(node => {
    const key = node.getAttribute("data-kpi");
    node.textContent = k[key].toString();
  });
}

function renderRegistry(){
  const q = $("#qSearch").value.trim().toLowerCase();
  const vendor = $("#qVendor").value;
  const type = $("#qType").value;
  const status = $("#qStatus").value;

  const rows = demo.data.programs
    .filter(p => !vendor || p.vendor===vendor)
    .filter(p => !type || p.type===type)
    .filter(p => {
      if(!q) return true;
      const hay = `${p.name} ${p.vendor} ${p.type} ${p.description}`.toLowerCase();
      return hay.includes(q);
    })
    .filter(p => {
      if(!status) return true;
      return (p.statuses[status] || 0) > 0;
    })
    .map(p => {
      const statBadges = ["ok","mismatch","offline","unknown"].map(k => fmtStatusBadge(k,p.statuses[k]||0)).join("");
      const vendorLabel = p.vendor==="qsys" ? "Q-SYS" : "RTI";
      const typeLabel = p.type==="qsys_core" ? "Q-SYS Core" : "RTI Processor";
      return `
      <div class="table__row">
        <div class="stack">
          <div class="pname">${p.name}</div>
          <div class="pmeta">${p.description}</div>
        </div>
        <div class="stack">
          <div>${vendorLabel}</div>
          <div class="pmeta">${typeLabel}</div>
        </div>
        <div class="stack">
          <div><span class="badge">${p.latestVersion}</span></div>
          <div class="pmeta">auto version_seq</div>
        </div>
        <div class="stack">
          <div><strong>${p.controllersCount}</strong></div>
          <div class="pmeta">affectés</div>
        </div>
        <div class="badges">${statBadges}</div>
        <div class="actions">
          <button class="linkBtn primary" data-open-program="${p.id}">Détails</button>
          <button class="linkBtn" data-list-ctrl="${p.latestVersionId}">LIST CTRL</button>
        </div>
      </div>`;
    });

  $("#programTable").innerHTML = rows.join("") || `<div class="table__row"><div class="muted">Aucun résultat</div></div>`;

  // bind row buttons
  $$("[data-open-program]").forEach(btn => {
    btn.addEventListener("click", () => {
      const pid = btn.getAttribute("data-open-program");
      const program = demo.data.programs.find(x=>x.id===pid);
      state.selectedProgramId = pid;
      state.selectedVersionId = program.latestVersionId;
      renderRelease(state.selectedVersionId);
      goView("release");
      window.scrollTo({top: 0, behavior: "smooth"});
    });
  });

  $$("[data-list-ctrl]").forEach(btn => {
    btn.addEventListener("click", () => openListCtrl(btn.getAttribute("data-list-ctrl")));
  });
}

function mdList(items){
  return `<ul>${items.map(x=>`<li>${escapeHtml(x)}</li>`).join("")}</ul>`;
}

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function renderRelease(versionId){
  const v = demo.data.versions[versionId];
  if(!v) return;

  $("#relTitle").textContent = `${v.title} — v${v.versionSeq}`;
  $("#relStatus").textContent = v.status.toUpperCase();
  $("#relStatus").className = "badge " + (v.status==="released" ? "ok" : "unknown");

  $("#relMeta").innerHTML = `
    <div class="tag">Créé: <span class="mono">${escapeHtml(v.createdAt)}</span></div>
    <div class="tag">Par: <span class="mono">${escapeHtml(v.createdBy)}</span></div>
    <div class="tag">Prev: <span class="mono">${escapeHtml(v.prev)}</span></div>
    <div class="tag">Version_seq: <span class="mono">${v.versionSeq}</span></div>
  `;

  $("#relChangelog").innerHTML = mdList(v.changelog);

  $("#relTargets").innerHTML = v.targets.map(t => `<span class="t">${escapeHtml(t)}</span>`).join("");
  $("#relArtifactName").textContent = v.artifact.name;
  $("#relArtifactMeta").innerHTML = `
    <div class="muted">Taille: ${escapeHtml(v.artifact.size)} · SHA256: <span style="font-family:var(--mono)">${escapeHtml(v.artifact.sha256)}</span></div>
    <div class="muted">Stockage: <span style="font-family:var(--mono)">${escapeHtml(v.artifact.storage)}</span></div>
  `;

  // rooms
  const rooms = v.rooms.map(r => {
    const stats = statusCounts(r.controllers);
    return `
      <div class="room" data-room="${r.code}">
        <div class="room__top">
          <div>
            <div class="room__name">${escapeHtml(r.code)}</div>
            <div class="room__meta">Pavillon: ${escapeHtml(r.building)} · Contrôleurs: ${r.controllers.length}</div>
          </div>
          <div class="badges">
            ${fmtStatusBadge("ok",stats.ok)}
            ${fmtStatusBadge("mismatch",stats.mismatch)}
            ${fmtStatusBadge("offline",stats.offline)}
            ${fmtStatusBadge("unknown",stats.unknown)}
          </div>
        </div>
        <div class="room__k">
          <span class="badge">v${v.versionSeq}</span>
          <span class="badge">${escapeHtml(v.status)}</span>
        </div>
      </div>
    `;
  });

  $("#roomsList").innerHTML = rooms.join("");

  // comment room select options
  const roomSelect = $("#commentRoom");
  roomSelect.innerHTML = `<option value="">(optionnel) Lier à une salle</option>` +
    v.rooms.map(r => `<option value="${r.code}">${r.code}</option>`).join("");

  // bind room click -> modal with controllers
  $$("[data-room]").forEach(el => {
    el.addEventListener("click", () => {
      const code = el.getAttribute("data-room");
      openRoomControllers(versionId, code);
    });
  });

  // update actions visibility (simulate RBAC view for demo)
  const publishBtn = $("#btnPublishRelease");
  const editBtn = $("#btnEditChangelog");
  if(v.status==="released"){
    publishBtn.disabled = true;
    editBtn.disabled = true;
  }else{
    publishBtn.disabled = false;
    editBtn.disabled = false;
  }

  // podio log
  renderPodioLog(versionId);
  renderComments(versionId);
}

function statusCounts(controllers){
  const c = {ok:0,mismatch:0,offline:0,unknown:0};
  controllers.forEach(x => c[x.status] = (c[x.status]||0)+1);
  return c;
}

function openModal(title, html){
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML = html;
  $("#modal").classList.add("open");
}

function closeModal(){
  $("#modal").classList.remove("open");
}

function openListCtrl(versionId){
  const v = demo.data.versions[versionId];
  const items = [];
  for(const room of v.rooms){
    for(const c of room.controllers){
      items.push({room: room.code, building: room.building, ...c});
    }
  }
  const rows = items.map(i => `
    <tr>
      <td>${escapeHtml(i.room)}</td>
      <td>${escapeHtml(i.building)}</td>
      <td><strong>${escapeHtml(i.name)}</strong><div class="pmeta">${escapeHtml(i.model)}</div></td>
      <td style="font-family:var(--mono)">${escapeHtml(i.ip)}</td>
      <td><span class="badge ${escapeHtml(i.status)}">${escapeHtml(i.status)}</span></td>
    </tr>
  `).join("");

  const html = `
    <p class="muted">Liste des contrôleurs affectés par <strong>${escapeHtml(v.title)} — v${v.versionSeq}</strong></p>
    <div style="overflow:auto;border:1px solid var(--line);border-radius:14px">
      <table style="width:100%;border-collapse:collapse">
        <thead style="background:var(--soft);color:var(--muted);text-transform:uppercase;font-size:12px;letter-spacing:.08em">
          <tr>
            <th style="text-align:left;padding:10px 12px">Salle</th>
            <th style="text-align:left;padding:10px 12px">Pavillon</th>
            <th style="text-align:left;padding:10px 12px">Contrôleur</th>
            <th style="text-align:left;padding:10px 12px">IP</th>
            <th style="text-align:left;padding:10px 12px">Statut</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
    <p class="muted" style="margin-top:10px">Dans la vraie app: filtres avancés (modèle, statut, pavillon), export CSV, liens vers détails équipement.</p>
  `;
  openModal("LIST CTRL", html);
}

function openRoomControllers(versionId, roomCode){
  const v = demo.data.versions[versionId];
  const r = v.rooms.find(x=>x.code===roomCode);
  const rows = r.controllers.map(c => `
    <div class="card" style="box-shadow:none;background:var(--soft);margin-bottom:10px">
      <div class="card__title">${escapeHtml(c.name)} <span class="badge ${escapeHtml(c.status)}">${escapeHtml(c.status)}</span></div>
      <div class="muted">Salle: <strong>${escapeHtml(r.code)}</strong> · Pavillon: <strong>${escapeHtml(r.building)}</strong></div>
      <div class="muted">IP: <span style="font-family:var(--mono)">${escapeHtml(c.ip)}</span> · Modèle: <strong>${escapeHtml(c.model)}</strong></div>
      <div class="muted">Version attendue: <span class="badge">v${v.versionSeq}</span> · Version détectée: <span class="badge">${c.status==="mismatch" ? "v6 (détecté)" : "v"+v.versionSeq}</span></div>
    </div>
  `).join("");

  openModal(`Salle ${r.code} — Contrôleurs`, rows + `<p class="muted">Dans SAVQonnect: ici on pourrait lancer des actions, ouvrir un BT, ou consulter l’historique.</p>`);
}

function renderRoles(){
  $("#rolesList").innerHTML = demo.roles.map(r => `
    <div class="role">
      <div class="role__name">${escapeHtml(r.name)}</div>
      <div class="role__desc">${escapeHtml(r.desc)}</div>
    </div>
  `).join("");
}

function renderPerms(){
  $("#permTable").innerHTML = demo.perms.map(p => `
    <div class="permRow">
      <div class="permRow__a">${escapeHtml(p.a)}</div>
      <div class="permRow__b">${escapeHtml(p.b)}</div>
    </div>
  `).join("");
}

function addComment(versionId, text, room){
  const when = new Date().toISOString().slice(0,19).replace("T"," ");
  state.comments.unshift({id: cryptoId(), versionId, text, room, who:"Technicien", when});
}

function cryptoId(){
  return Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
}

function renderComments(versionId){
  const list = $("#commentsList");
  const items = state.comments.filter(c=>c.versionId===versionId);
  if(items.length===0){
    list.innerHTML = `<div class="muted">Aucun commentaire pour l’instant. (Démo)</div>`;
    return;
  }
  list.innerHTML = items.map(c => `
    <div class="comment">
      <div class="comment__top">
        <div class="comment__who">${escapeHtml(c.who)}</div>
        <div class="comment__when">${escapeHtml(c.when)}</div>
      </div>
      <div class="comment__body">${escapeHtml(c.text)}</div>
      ${c.room ? `<div class="comment__room">Salle liée: <span>${escapeHtml(c.room)}</span></div>` : ``}
    </div>
  `).join("");
}

function podioKey(versionId, roomCode){ return `${versionId}:${roomCode}`; }

function publishPodioNotes(versionId){
  const v = demo.data.versions[versionId];
  const results = [];
  for(const room of v.rooms){
    const key = podioKey(versionId, room.code);
    if(state.podioPosted.has(key)){
      results.push({room: room.code, status:"skipped", msg:"Déjà publié (idempotent)"});
      continue;
    }
    state.podioPosted.add(key);
    results.push({room: room.code, status:"posted", msg:"Note créée dans Podio (simulé)"});
  }
  renderPodioLog(versionId, results);
  toast("Podio", "Publication simulée: notes par salle traitées.");
}

function resetPodio(versionId){
  const v = demo.data.versions[versionId];
  for(const room of v.rooms){
    state.podioPosted.delete(podioKey(versionId, room.code));
  }
  renderPodioLog(versionId);
  toast("Podio", "Démo Podio réinitialisée.");
}

function renderPodioLog(versionId, lastResults=null){
  const v = demo.data.versions[versionId];
  const el = $("#podioLog");
  const items = v.rooms.map(room => {
    const posted = state.podioPosted.has(podioKey(versionId, room.code));
    return {
      room: room.code,
      status: posted ? "posted" : "pending",
      msg: posted ? "Déjà publié (log DB idempotent)" : "En attente",
    };
  });

  const mapStatus = (s) => {
    if(s==="posted") return `<span class="badge ok">posted</span>`;
    if(s==="skipped") return `<span class="badge unknown">skipped</span>`;
    if(s==="failed") return `<span class="badge offline">failed</span>`;
    return `<span class="badge unknown">pending</span>`;
  };

  const list = (lastResults || items).map(i => `
    <div class="podioItem">
      <div class="podioItem__left">
        <div class="podioItem__title">${escapeHtml(i.room)}</div>
        <div class="podioItem__sub">${escapeHtml(i.msg)}</div>
      </div>
      <div>${mapStatus(i.status)}</div>
    </div>
  `).join("");

  el.innerHTML = list;
}

function toast(title, msg){
  openModal(title, `<p class="muted">${escapeHtml(msg)}</p>
  <p class="muted">Astuce: dans la vraie app, cette action est réservée au rôle <strong>release_manager</strong> et écrit dans <code>podio_version_room_notes</code>.</p>`);
}

function goView(name){
  // highlight nav
  $$(".nav__btn").forEach(b => b.classList.toggle("active", b.getAttribute("data-view")===name));
  // scroll to section
  const section = $(`#view_${name}`);
  if(section) section.scrollIntoView({behavior:"smooth", block:"start"});
}

function bindUI(){
  // nav
  $$(".nav__btn").forEach(b => {
    b.addEventListener("click", () => goView(b.getAttribute("data-view")));
  });

  // scroll buttons
  $$("[data-scroll]").forEach(b => {
    b.addEventListener("click", () => {
      const id = b.getAttribute("data-scroll");
      const el = $(id);
      if(el) el.scrollIntoView({behavior:"smooth", block:"start"});
    });
  });

  // filters
  ["qSearch","qVendor","qType","qStatus"].forEach(id => {
    const el = $("#"+id);
    el.addEventListener("input", renderRegistry);
    el.addEventListener("change", renderRegistry);
  });
  $("#btnReset").addEventListener("click", () => {
    $("#qSearch").value = "";
    $("#qVendor").value = "";
    $("#qType").value = "";
    $("#qStatus").value = "";
    renderRegistry();
  });

  // theme
  $("#btnTheme").addEventListener("click", () => {
    state.theme = (state.theme==="dark") ? "light" : "dark";
    initTheme();
  });

  // modal close
  $("#modal").addEventListener("click", (e) => {
    const t = e.target;
    if(t && t.getAttribute && t.getAttribute("data-close")==="1") closeModal();
  });

  // release actions
  $("#btnDownloadMock").addEventListener("click", () => {
    openModal("Téléchargement (démo)", `<p class="muted">Dans la vraie app, le backend renvoie une <strong>URL GET présignée</strong> et le navigateur télécharge directement depuis MinIO.</p>
    <p class="muted">Cela évite tout streaming via Go, donc <strong>zéro surcharge backend</strong>.</p>`);
  });

  $("#btnPublishRelease").addEventListener("click", () => {
    const v = demo.data.versions[state.selectedVersionId];
    if(v.status==="released"){ toast("Release", "Déjà publié."); return; }
    v.status = "released";
    renderRelease(state.selectedVersionId);
    toast("Release", "Release publiée (simulé). Changelog verrouillé (readonly).");
  });

  $("#btnEditChangelog").addEventListener("click", () => {
    const v = demo.data.versions[state.selectedVersionId];
    if(v.status!=="draft"){ toast("Changelog", "Readonly après publication."); return; }
    openModal("Éditer changelog (démo)", `<p class="muted">Ici, l’intégrateur édite le changelog officiel tant que la version est <strong>DRAFT</strong>.</p>
    <p class="muted">Après publication, toute correction doit être auditée (append-only ou log d’édition).</p>`);
  });

  $("#btnAddComment").addEventListener("click", () => {
    const txt = $("#commentText").value.trim();
    if(!txt) return;
    const room = $("#commentRoom").value;
    addComment(state.selectedVersionId, txt, room);
    $("#commentText").value = "";
    $("#commentRoom").value = "";
    renderComments(state.selectedVersionId);
  });

  $("#btnPodioNotes").addEventListener("click", () => publishPodioNotes(state.selectedVersionId));
  $("#btnPodioReset").addEventListener("click", () => resetPodio(state.selectedVersionId));

  $("#btnDemoAction").addEventListener("click", () => publishPodioNotes(state.selectedVersionId));
}

function init(){
  initTheme();
  renderFeatures();
  renderRoles();
  renderPerms();
  renderKPIs();
  renderRegistry();
  renderRelease(state.selectedVersionId);

  // default nav state
  $$(".nav__btn")[0].classList.add("active");
}

document.addEventListener("DOMContentLoaded", () => {
  bindUI();
  init();
});
