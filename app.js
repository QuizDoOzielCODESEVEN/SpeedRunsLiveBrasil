// ===== UTILS =====
function toast(msg, color = '#7c3aed') {
  const t = document.createElement('div');
  t.className = 'toast';
  t.style.borderColor = color;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function formatTime(ms) {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;
}

function updateNavUser() {
  const user = DB.getCurrentUser();
  const area = document.getElementById('nav-user-area');
  if (!area) return;
  if (user) {
    area.innerHTML = `<span style="color:var(--muted);font-size:.9rem">Olá, <b style="color:var(--accent)">${user.username}</b></span>
      <button class="btn btn-outline btn-sm" onclick="logout()">Sair</button>`;
  } else {
    area.innerHTML = `<a href="pages/login.html" class="btn btn-outline btn-sm">Entrar</a>
      <a href="pages/register.html" class="btn btn-primary btn-sm">Criar Conta</a>`;
  }
}

function logout() {
  DB.logout();
  window.location.href = '/index.html';
}

// ===== TWITCH EMBED =====
function loadTwitchChannel(channel) {
  const frame = document.getElementById('twitch-frame');
  if (!frame) return;
  const hostname = window.location.hostname || 'localhost';
  frame.src = `https://player.twitch.tv/?channel=${channel}&parent=${hostname}&autoplay=false`;
}

function initTwitchInput() {
  const btn = document.getElementById('load-channel-btn');
  const input = document.getElementById('twitch-channel-input');
  if (!btn || !input) return;
  btn.addEventListener('click', () => {
    const ch = input.value.trim();
    if (ch) loadTwitchChannel(ch);
  });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });
}

// ===== RACES =====
function getRaceStatusLabel(status) {
  const map = { open: 'Aberta', progress: 'Em Andamento', done: 'Finalizada' };
  return map[status] || status;
}

function renderRaceCards(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const races = DB.getRaces();
  if (!races.length) {
    container.innerHTML = '<p style="color:var(--muted)">Nenhuma race criada ainda.</p>';
    return;
  }
  container.innerHTML = races.map(r => `
    <div class="card">
      <h3>${r.game}</h3>
      <p>${r.category} • ${r.runners.length} runner(s)</p>
      <span class="status-badge status-${r.status}">${getRaceStatusLabel(r.status)}</span>
      <br><br>
      <a href="pages/race.html?id=${r.id}" class="btn btn-accent btn-sm">Ver Race</a>
    </div>
  `).join('');
}

// ===== REPORT =====
function reportRunner(raceId, targetUsername) {
  const user = DB.getCurrentUser();
  if (!user) { toast('Você precisa estar logado para reportar!', '#ff1744'); return; }

  const reports = DB.getReports();
  const already = reports.find(r => r.raceId === raceId && r.target === targetUsername && r.by === user.username);
  if (already) { toast('Você já reportou esse runner!', '#ff9800'); return; }

  reports.push({ raceId, target: targetUsername, by: user.username, at: Date.now() });
  DB.saveReports(reports);

  // Conta reports únicos para esse runner nessa race
  const count = reports.filter(r => r.raceId === raceId && r.target === targetUsername).length;

  // Ban automático com 3+ reports
  if (count >= 3) {
    const banned = DB.getBanned();
    if (!banned.includes(targetUsername)) {
      banned.push(targetUsername);
      DB.saveBanned(banned);
      toast(`${targetUsername} foi BANIDO por trapaça!`, '#ff1744');
    }
  } else {
    toast(`Report enviado! (${count}/3 para ban automático)`, '#ff9800');
  }
}
