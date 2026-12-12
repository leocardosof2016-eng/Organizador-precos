import { db } from "./firebase-config.js";
import { protegerRota, iniciarMonitoramentoRede } from "./auth-guard.js";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

let produtos = [];

const listaEl = document.getElementById("admin-lista");
const buscaInput = document.getElementById("admin-busca");
const modal = document.getElementById("modal-produto");
const form = document.getElementById("form-produto");

iniciarMonitoramentoRede();

// Garante que apenas o chefe acesse esta página
protegerRota("admin", () => {
  carregarProdutosAdmin();
});

function carregarProdutosAdmin() {
  const q = query(collection(db, "produtos"), orderBy("nome"));

  onSnapshot(q, (snapshot) => {
    produtos = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderizarListaAdmin();
  });
}

function escaparHTML(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function formatarBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function renderizarListaAdmin() {
  const termo = buscaInput.value.toLowerCase().trim();
  const filtrados = produtos.filter((p) => p.nome.toLowerCase().includes(termo));

  if (filtrados.length === 0) {
    listaEl.innerHTML = `
      <div class="bg-white rounded-xl p-8 text-center border border-slate-200 text-slate-500">
        Nenhum produto cadastrado ou encontrado.
      </div>
    `;
    return;
  }

  listaEl.innerHTML = filtrados.map((p) => {
    const ativo = p.ativo !== false;

    return `
      <div class="bg-white rounded-xl p-4 shadow-sm border border-slate-200 ${ativo ? "" : "opacity-60"}">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="font-bold text-slate-800">${escaparHTML(p.nome)}</h3>
            <span class="inline-block mt-1 text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
              ${escaparHTML(p.categoria || "Outros")}
            </span>
            ${!ativo ? '<span class="ml-1 text-xs px-2 py-0.5 rounded bg-red-100 text-red-700 font-semibold">Inativo</span>' : ""}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-sm">
          <div>
            <span class="block text-xs text-slate-500">Filial 1</span>
            <strong class="text-emerald-700 font-extrabold">${formatarBRL(p.preco_filial_1)}</strong>
          </div>
          <div>
            <span class="block text-xs text-slate-500">Filial 2</span>
            <strong class="text-emerald-700 font-extrabold">${formatarBRL(p.preco_filial_2)}</strong>
          </div>
        </div>

        <div class="flex items-center gap-2 mt-3 pt-3 border-t border-slate-100">
          <button
            data-acao="editar"
            data-id="${p.id}"
            class="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition"
          >
            Editar Preços
          </button>

          <button
            data-acao="alternar"
            data-id="${p.id}"
            class="px-3 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs transition"
          >
            ${ativo ? "Inativar" : "Ativar"}
          </button>

          <button
            data-acao="excluir"
            data-id="${p.id}"
            class="px-3 py-2 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 font-semibold text-xs transition"
          >
            Excluir
          </button>
        </div>
      </div>
    `;
  }).join("");
}

buscaInput.addEventListener("input", renderizarListaAdmin);

// Delegação de eventos nos botões dos cards
listaEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-acao]");
  if (!btn) return;

  const { acao, id } = btn.dataset;
  const produto = produtos.find((p) => p.id === id);
  if (!produto) return;

  if (acao === "editar") {
    abrirModalEdicao(produto);
  } else if (acao === "alternar") {
    await updateDoc(doc(db, "produtos", id), {
      ativo: produto.ativo === false,
      atualizado_em: serverTimestamp()
    });
  } else if (acao === "excluir") {
    if (confirm(`Deseja excluir permanentemente "${produto.nome}"?`)) {
      await deleteDoc(doc(db, "produtos", id));
    }
  }
});

// Controles do Modal
document.getElementById("btn-novo-produto").addEventListener("click", () => {
  form.reset();
  document.getElementById("prod-id").value = "";
  document.getElementById("prod-ativo").checked = true;
  document.getElementById("modal-titulo").textContent = "Novo Produto";
  modal.classList.remove("hidden");
});

function abrirModalEdicao(p) {
  document.getElementById("prod-id").value = p.id;
  document.getElementById("prod-nome").value = p.nome;
  document.getElementById("prod-categoria").value = p.categoria || "Cervejas";
  document.getElementById("prod-preco-1").value = p.preco_filial_1;
  document.getElementById("prod-preco-2").value = p.preco_filial_2;
  document.getElementById("prod-ativo").checked = p.ativo !== false;
  document.getElementById("modal-titulo").textContent = "Editar Produto / Preços";
  modal.classList.remove("hidden");
}

function fecharModal() {
  modal.classList.add("hidden");
}

document.getElementById("btn-fechar-modal").addEventListener("click", fecharModal);
document.getElementById("btn-cancelar").addEventListener("click", fecharModal);

// Salvar (Criar ou Atualizar)
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = document.getElementById("prod-id").value;
  const dados = {
    nome: document.getElementById("prod-nome").value.trim(),
    categoria: document.getElementById("prod-categoria").value,
    preco_filial_1: parseFloat(document.getElementById("prod-preco-1").value),
    preco_filial_2: parseFloat(document.getElementById("prod-preco-2").value),
    ativo: document.getElementById("prod-ativo").checked,
    atualizado_em: serverTimestamp()
  };

  // Fecha o modal imediatamente (se estiver offline, o Firestore enfileira e sincroniza sozinho)
  fecharModal();

  try {
    if (id) {
      await updateDoc(doc(db, "produtos", id), dados);
    } else {
      await addDoc(collection(db, "produtos"), dados);
    }
  } catch (error) {
    console.error("Erro ao salvar produto:", error);
    alert("Não foi possível salvar. Verifique se você está logado como administrador.");
  }
});