import { auth, EMAIL_CHEFE } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// 1. Registra o Service Worker em todas as páginas
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.error("Falha ao registrar Service Worker:", err);
    });
  });
}

// 2. Atualiza o selo de conexão (Online / Modo Offline)
export function iniciarMonitoramentoRede(elementoBadgeId = "status-badge") {
  const badge = document.getElementById(elementoBadgeId);
  if (!badge) return;

  const atualizar = () => {
    if (navigator.onLine) {
      badge.textContent = "🟢 Online";
      badge.className = "text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30";
    } else {
      badge.textContent = "🟠 Modo Offline";
      badge.className = "text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30";
    }
  };

  window.addEventListener("online", atualizar);
  window.addEventListener("offline", atualizar);
  atualizar();
}

// 3. Proteção de Rotas (MPA) com caminhos relativos (./)
// tipoRota: 'login' | 'balcao' | 'admin'
export function protegerRota(tipoRota, callbackSucesso) {
  onAuthStateChanged(auth, (user) => {
    // Rota de Login: se já está logado, vai direto para a tabela
    if (tipoRota === "login") {
      if (user) {
        window.location.replace("./index.html");
      } else if (callbackSucesso) {
        callbackSucesso();
      }
      return;
    }

    // Demais rotas exigem usuário autenticado
    if (!user) {
      window.location.replace("./login.html");
      return;
    }

    const isChefe = user.email === EMAIL_CHEFE;

    // Rota Admin: bloqueia atendentes comuns
    if (tipoRota === "admin" && !isChefe) {
      window.location.replace("./index.html");
      return;
    }

    if (callbackSucesso) {
      callbackSucesso(user, isChefe);
    }
  });
}

// 4. Função padrão de Logout
export async function fazerLogout() {
  await signOut(auth);
  window.location.replace("./login.html");
}