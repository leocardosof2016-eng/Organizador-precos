import { db } from "./firebase-config.js";
import { protegerRota, iniciarMonitoramentoRede } from "./auth-guard.js";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  setDoc,
  arrayUnion,
  arrayRemove,
  doc,
  serverTimestamp,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const CATEGORIAS_PADRAO = [
  "Cervejas",
  "Refrigerantes",
  "Destilados",
  "Águas e Sucos",
  "Outros"
];

const categoriasDocRef = doc(db, "configuracoes", "categorias");

// Estado da tela
let produtos = [];
let categorias = [...CATEGORIAS_PADRAO];
let categoriasCarregadas = false;
let produtosCarregados = false;
let categoriaFiltroAtual = "Todas";
let statusFiltroAtual = "todos"; // "todos" | "ativos" | "inativos"

// Elementos — Produtos, Filtros e Variações
const listaEl = document.getElementById("admin-lista");
const buscaInput = document.getElementById("admin-busca");
const btnLimparBusca = document.getElementById("btn-limpar-admin-busca");
const categoriasBarEl = document.getElementById("admin-categorias-bar");
const contadorEl = document.getElementById("admin-contador-resultados");
const statusFiltroSelect = document.getElementById("admin-status-filtro");
const modal = document.getElementById("modal-produto");
const form = document.getElementById("form-produto");
const selectCategoria = document.getElementById("prod-categoria");
const listaVariacoesFormEl = document.getElementById("lista-variacoes-form");
const btnAddVariacao = document.getElementById("btn-add-variacao");

// Elementos — Categorias
const modalCategorias = document.getElementById("modal-categorias");
const formCategoria = document.getElementById("form-categoria");
const inputNovaCategoria = document.getElementById("nova-categoria-input");
const erroCategoriaEl = document.getElementById("categoria-erro");
const listaCategoriasEl = document.getElementById("lista-categorias-admin");

iniciarMonitoramentoRede();

// Garante que apenas o chefe acesse esta página
protegerRota("admin", () => {
  carregarCategoriasAdmin();
  carregarProdutosAdmin();
});

// ============================================================================
// 1. GESTÃO DE CATEGORIAS (1 única leitura no documento configuracoes/categorias)
// ============================================================================
let inicializacaoCategoriasTentada = false;

function carregarCategoriasAdmin() {
  onSnapshot(categoriasDocRef, async (docSnap) => {
    if (!docSnap.exists()) {
      // Inicializa automaticamente o documento na primeira execução
      categorias = [...CATEGORIAS_PADRAO];

      // Evita loop infinito e impede tentativa de criação a partir de cache local vazio
      if (!docSnap.metadata.fromCache && !inicializacaoCategoriasTentada) {
        inicializacaoCategoriasTentada = true;
        try {
          await setDoc(categoriasDocRef, { lista: CATEGORIAS_PADRAO });
        } catch (err) {
          console.error("Erro ao inicializar categorias padrão:", err);
        }
      }
    } else {
      categorias = Array.isArray(docSnap.data().lista) ? docSnap.data().lista : [];
    }

    categoriasCarregadas = true;
    renderizarListaCategoriasAdmin();
    renderizarFiltrosCategoriasAdmin();
    atualizarSelectCategorias(selectCategoria.value);

    if (produtosCarregados) {
      renderizarListaAdmin();
    }
  }, (error) => {
    console.error("Erro ao ler categorias:", error);
    renderizarFiltrosCategoriasAdmin();
  });
}

function renderizarListaCategoriasAdmin() {
  if (categorias.length === 0) {
    listaCategoriasEl.innerHTML = `
      <div class="p-4 text-center text-xs text-slate-500">
        Nenhuma categoria cadastrada. Adicione uma acima.
      </div>
    `;
    return;
  }

  listaCategoriasEl.innerHTML = categorias.map((cat) => `
    <div class="flex items-center justify-between px-3.5 py-2.5 bg-white">
      <span class="text-sm font-medium text-slate-800">${escaparHTML(cat)}</span>
      <button
        type="button"
        data-remover-cat="${escaparHTML(cat)}"
        class="text-xs font-semibold px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition"
      >
        Remover
      </button>
    </div>
  `).join("");
}

// Detecta categorias excluídas que ainda possuem produtos vinculados
function obterCategoriasExcluidasComProdutos() {
  if (!categoriasCarregadas) return [];

  const vistas = new Set();
  const excluidas = [];

  produtos.forEach((p) => {
    const cat = (p.categoria || "Outros").trim();
    if (!categorias.includes(cat) && !vistas.has(cat)) {
      vistas.add(cat);
      excluidas.push(cat);
    }
  });

  return excluidas;
}

function renderizarFiltrosCategoriasAdmin() {
  const excluidas = obterCategoriasExcluidasComProdutos();
  const opcoesValidas = ["Todas", ...categorias, ...excluidas];

  // Se a categoria filtrada deixou de existir e não tem mais produtos, volta para "Todas"
  if (!opcoesValidas.includes(categoriaFiltroAtual)) {
    categoriaFiltroAtual = "Todas";
  }

  categoriasBarEl.innerHTML = opcoesValidas.map((cat) => {
    const ativo = cat === categoriaFiltroAtual;
    const foiExcluida = excluidas.includes(cat);

    let classes;
    if (foiExcluida) {
      classes = ativo
        ? "cat-admin-btn shrink-0 px-3 py-1.5 rounded-full bg-amber-500 text-slate-950 transition"
        : "cat-admin-btn shrink-0 px-3 py-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition";
    } else {
      classes = ativo
        ? "cat-admin-btn shrink-0 px-3 py-1.5 rounded-full bg-blue-600 text-white transition"
        : "cat-admin-btn shrink-0 px-3 py-1.5 rounded-full bg-slate-800 text-slate-300 hover:text-white transition";
    }

    const rotulo = foiExcluida ? `${cat} (excluída)` : cat;
    return `<button type="button" data-filtro-cat="${escaparHTML(cat)}" class="${classes}">${escaparHTML(rotulo)}</button>`;
  }).join("");
}

// Delegação de clique nos botões dinâmicos de filtro por categoria
categoriasBarEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-filtro-cat]");
  if (!btn) return;

  categoriaFiltroAtual = btn.dataset.filtroCat;
  renderizarFiltrosCategoriasAdmin();
  renderizarListaAdmin();
});

// Preenche o <select> mantendo a integridade caso a categoria do produto tenha sido excluída
function atualizarSelectCategorias(categoriaPreservada = null) {
  const opcoes = [...categorias];

  if (
    categoriaPreservada &&
    !opcoes.some((c) => c.toLowerCase() === categoriaPreservada.toLowerCase())
  ) {
    opcoes.push(categoriaPreservada);
  }

  if (opcoes.length === 0) {
    opcoes.push("Outros");
  }

  selectCategoria.innerHTML = opcoes.map((cat) => {
    const foiExcluida =
      categoriaPreservada &&
      cat === categoriaPreservada &&
      !categorias.includes(cat);

    const rotulo = foiExcluida ? `${cat} (excluída)` : cat;
    return `<option value="${escaparHTML(cat)}">${escaparHTML(rotulo)}</option>`;
  }).join("");

  if (categoriaPreservada) {
    selectCategoria.value = categoriaPreservada;
  }
}

function mostrarErroCategoria(msg) {
  erroCategoriaEl.textContent = msg;
  erroCategoriaEl.classList.remove("hidden");
}

function limparErroCategoria() {
  erroCategoriaEl.textContent = "";
  erroCategoriaEl.classList.add("hidden");
}

// Abrir e fechar modal de categorias
document.getElementById("btn-gerenciar-categorias").addEventListener("click", () => {
  limparErroCategoria();
  inputNovaCategoria.value = "";
  modalCategorias.classList.remove("hidden");
  inputNovaCategoria.focus();
});

document.getElementById("btn-fechar-modal-cat").addEventListener("click", () => {
  modalCategorias.classList.add("hidden");
});

// Adicionar categoria (bloqueando vazia e duplicadas case-insensitive)
formCategoria.addEventListener("submit", async (e) => {
  e.preventDefault();
  limparErroCategoria();

  const nomeLimpo = inputNovaCategoria.value.trim().replace(/\s+/g, " ");

  if (!nomeLimpo) {
    mostrarErroCategoria("Digite o nome da categoria.");
    return;
  }

  const duplicada = categorias.some(
    (c) => c.toLowerCase() === nomeLimpo.toLowerCase()
  );

  if (duplicada) {
    mostrarErroCategoria(`A categoria "${nomeLimpo}" já está cadastrada.`);
    return;
  }

  inputNovaCategoria.value = "";

  try {
    await setDoc(
      categoriasDocRef,
      { lista: arrayUnion(nomeLimpo) },
      { merge: true }
    );
  } catch (err) {
    console.error("Erro ao adicionar categoria:", err);
    mostrarErroCategoria("Não foi possível salvar a categoria.");
  }
});

// Excluir categoria
listaCategoriasEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-remover-cat]");
  if (!btn) return;

  const cat = btn.dataset.removerCat;
  if (!confirm(`Remover a categoria "${cat}"? Produtos já cadastrados nela não serão apagados.`)) {
    return;
  }

  try {
    await setDoc(
      categoriasDocRef,
      { lista: arrayRemove(cat) },
      { merge: true }
    );
  } catch (err) {
    console.error("Erro ao remover categoria:", err);
    mostrarErroCategoria("Erro ao remover categoria.");
  }
});

// ============================================================================
// 2. RETROCOMPATIBILIDADE E LINHAS DINÂMICAS DE VARIAÇÕES
// ============================================================================
function obterVariacoesProduto(produto) {
  if (Array.isArray(produto.variacoes) && produto.variacoes.length > 0) {
    return produto.variacoes;
  }
  return [
    {
      descricao: "Padrão",
      preco_filial_1: Number(produto.preco_filial_1 || 0),
      preco_filial_2: Number(produto.preco_filial_2 || 0)
    }
  ];
}

function adicionarLinhaVariacao(dados = { descricao: "", preco_filial_1: "", preco_filial_2: "" }) {
  const item = document.createElement("div");
  item.className = "variacao-item bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2.5";

  item.innerHTML = `
    <div class="flex items-center gap-2">
      <input
        type="text"
        required
        placeholder="Descrição (ex: Unidade, Fardo 12un, Gelada)"
        class="var-descricao flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
      >
      <button
        type="button"
        title="Remover variação"
        class="btn-remover-var px-2.5 py-2 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs transition disabled:opacity-40 disabled:cursor-not-allowed"
      >
        ✕
      </button>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Filial 1 (R$)</label>
        <input
          type="number"
          step="0.01"
          min="0"
          required
          placeholder="0.00"
          class="var-preco-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Filial 2 (R$)</label>
        <input
          type="number"
          step="0.01"
          min="0"
          required
          placeholder="0.00"
          class="var-preco-2 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
      </div>
    </div>
  `;

  item.querySelector(".var-descricao").value = dados.descricao ?? "";
  item.querySelector(".var-preco-1").value =
    dados.preco_filial_1 !== "" && dados.preco_filial_1 !== undefined ? dados.preco_filial_1 : "";
  item.querySelector(".var-preco-2").value =
    dados.preco_filial_2 !== "" && dados.preco_filial_2 !== undefined ? dados.preco_filial_2 : "";

  listaVariacoesFormEl.appendChild(item);
  atualizarEstadoBotoesRemover();
  return item;
}

function atualizarEstadoBotoesRemover() {
  const itens = listaVariacoesFormEl.querySelectorAll(".variacao-item");
  const bloquearRemocao = itens.length <= 1;

  itens.forEach((item) => {
    const btnRemover = item.querySelector(".btn-remover-var");
    if (btnRemover) {
      btnRemover.disabled = bloquearRemocao;
    }
  });
}

btnAddVariacao.addEventListener("click", () => {
  const novaLinha = adicionarLinhaVariacao();
  novaLinha.querySelector(".var-descricao").focus();
});

listaVariacoesFormEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-remover-var");
  if (!btn || btn.disabled) return;

  const itens = listaVariacoesFormEl.querySelectorAll(".variacao-item");
  if (itens.length <= 1) return;

  btn.closest(".variacao-item").remove();
  atualizarEstadoBotoesRemover();
});

// ============================================================================
// 3. GESTÃO DE PRODUTOS (CRUD) E FILTROS
// ============================================================================
function carregarProdutosAdmin() {
  const q = query(collection(db, "produtos"), orderBy("nome"));

  onSnapshot(q, (snapshot) => {
    produtos = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    produtosCarregados = true;
    renderizarFiltrosCategoriasAdmin();
    renderizarListaAdmin();
  }, (error) => {
    console.error("Erro ao ler produtos:", error);
    contadorEl.textContent = "Erro ao carregar dados. Verifique sua conexão.";
  });
}

// Normaliza texto para busca sem acentos (ex: "agua" encontra "Água")
function normalizar(texto) {
  return (texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function escaparHTML(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function formatarBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function limparTodosFiltros() {
  buscaInput.value = "";
  btnLimparBusca.classList.add("hidden");
  categoriaFiltroAtual = "Todas";
  statusFiltroAtual = "todos";
  statusFiltroSelect.value = "todos";
  renderizarFiltrosCategoriasAdmin();
  renderizarListaAdmin();
}

function renderizarListaAdmin() {
  const termo = normalizar(buscaInput.value.trim());

  const filtrados = produtos.filter((p) => {
    const ativo = p.ativo !== false;
    if (statusFiltroAtual === "ativos" && !ativo) return false;
    if (statusFiltroAtual === "inativos" && ativo) return false;

    const catProduto = (p.categoria || "Outros").trim();
    const bateCategoria = categoriaFiltroAtual === "Todas" || catProduto === categoriaFiltroAtual;
    if (!bateCategoria) return false;

    if (!termo) return true;

    const variacoes = obterVariacoesProduto(p);
    const bateNome = normalizar(p.nome).includes(termo);
    const bateVariacao = variacoes.some((v) => normalizar(v.descricao).includes(termo));
    return bateNome || bateVariacao;
  });

  const detalheCategoria = categoriaFiltroAtual !== "Todas" ? ` • ${categoriaFiltroAtual}` : "";
  const detalheStatus =
    statusFiltroAtual === "ativos"
      ? " • Ativos"
      : statusFiltroAtual === "inativos"
        ? " • Inativos"
        : "";

  contadorEl.textContent = `${filtrados.length} de ${produtos.length} produto(s)${detalheCategoria}${detalheStatus}`;

  const temFiltroAtivo =
    termo.length > 0 || categoriaFiltroAtual !== "Todas" || statusFiltroAtual !== "todos";

  if (filtrados.length === 0) {
    listaEl.innerHTML = `
      <div class="bg-white rounded-xl p-8 text-center border border-slate-200 text-slate-500">
        <p>${produtos.length === 0 ? "Nenhum produto cadastrado ainda." : "Nenhum produto encontrado para este filtro."}</p>
        ${temFiltroAtivo ? `
          <button
            type="button"
            id="btn-limpar-filtros"
            class="mt-3 px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
          >
            Limpar filtros
          </button>
        ` : ""}
      </div>
    `;
    return;
  }

  listaEl.innerHTML = filtrados.map((p) => {
    const ativo = p.ativo !== false;
    const variacoes = obterVariacoesProduto(p);
    const catProduto = (p.categoria || "Outros").trim();
    const catExcluida = categoriasCarregadas && !categorias.includes(catProduto);

    const badgeCategoriaClass = catExcluida
      ? "bg-amber-100 text-amber-800"
      : "bg-slate-100 text-slate-600";

    const rotuloCategoria = catExcluida ? `${catProduto} (excluída)` : catProduto;

    return `
      <div class="bg-white rounded-xl p-4 shadow-sm border border-slate-200 ${ativo ? "" : "opacity-60"}">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="font-bold text-slate-800">${escaparHTML(p.nome)}</h3>
            <span class="inline-block mt-1 text-xs px-2 py-0.5 rounded font-medium ${badgeCategoriaClass}">
              ${escaparHTML(rotuloCategoria)}
            </span>
            ${!ativo ? '<span class="ml-1 text-xs px-2 py-0.5 rounded bg-red-100 text-red-700 font-semibold">Inativo</span>' : ""}
          </div>
        </div>

        <!-- Lista de Variações e Preços nas Duas Filiais -->
        <div class="mt-3 rounded-lg bg-slate-50 border border-slate-100 divide-y divide-slate-200/70 text-xs">
          ${variacoes.map((v) => `
            <div class="px-3 py-2 flex items-center justify-between gap-2">
              <span class="font-semibold text-slate-700 break-words flex-1">
                ${escaparHTML(v.descricao)}
              </span>
              <div class="flex items-center gap-3 shrink-0 text-right">
                <div>
                  <span class="block text-[10px] text-slate-400">Filial 1</span>
                  <strong class="text-emerald-700 font-extrabold">${formatarBRL(v.preco_filial_1)}</strong>
                </div>
                <div>
                  <span class="block text-[10px] text-slate-400">Filial 2</span>
                  <strong class="text-emerald-700 font-extrabold">${formatarBRL(v.preco_filial_2)}</strong>
                </div>
              </div>
            </div>
          `).join("")}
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

// Eventos de Busca e Filtro de Status
buscaInput.addEventListener("input", () => {
  btnLimparBusca.classList.toggle("hidden", buscaInput.value.length === 0);
  renderizarListaAdmin();
});

btnLimparBusca.addEventListener("click", () => {
  buscaInput.value = "";
  btnLimparBusca.classList.add("hidden");
  buscaInput.focus();
  renderizarListaAdmin();
});

statusFiltroSelect.addEventListener("change", () => {
  statusFiltroAtual = statusFiltroSelect.value;
  renderizarListaAdmin();
});

listaEl.addEventListener("click", async (e) => {
  if (e.target.closest("#btn-limpar-filtros")) {
    limparTodosFiltros();
    return;
  }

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

document.getElementById("btn-novo-produto").addEventListener("click", () => {
  form.reset();
  document.getElementById("prod-id").value = "";
  document.getElementById("prod-ativo").checked = true;

  // Pré-seleciona a categoria filtrada atualmente (se for uma categoria ativa)
  const categoriaInicial =
    categoriaFiltroAtual !== "Todas" && categorias.includes(categoriaFiltroAtual)
      ? categoriaFiltroAtual
      : (categorias[0] || "Outros");
  atualizarSelectCategorias(categoriaInicial);

  // Inicia automaticamente com 1 linha de variação em branco
  listaVariacoesFormEl.innerHTML = "";
  adicionarLinhaVariacao();

  document.getElementById("modal-titulo").textContent = "Novo Produto";
  modal.classList.remove("hidden");
});

function abrirModalEdicao(p) {
  document.getElementById("prod-id").value = p.id;
  document.getElementById("prod-nome").value = p.nome;
  atualizarSelectCategorias(p.categoria || "Outros");
  document.getElementById("prod-ativo").checked = p.ativo !== false;

  // Carrega as variações existentes (ou converte produto legado automaticamente)
  listaVariacoesFormEl.innerHTML = "";
  const variacoes = obterVariacoesProduto(p);
  variacoes.forEach((v) => adicionarLinhaVariacao(v));

  document.getElementById("modal-titulo").textContent = "Editar Produto / Preços";
  modal.classList.remove("hidden");
}

function fecharModal() {
  modal.classList.add("hidden");
}

document.getElementById("btn-fechar-modal").addEventListener("click", fecharModal);
document.getElementById("btn-cancelar").addEventListener("click", fecharModal);

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const itensVariacao = Array.from(listaVariacoesFormEl.querySelectorAll(".variacao-item"));
  const variacoes = itensVariacao.map((item) => ({
    descricao: item.querySelector(".var-descricao").value.trim(),
    preco_filial_1: parseFloat(item.querySelector(".var-preco-1").value),
    preco_filial_2: parseFloat(item.querySelector(".var-preco-2").value)
  }));

  if (variacoes.length === 0 || variacoes.some((v) => !v.descricao || Number.isNaN(v.preco_filial_1) || Number.isNaN(v.preco_filial_2))) {
    alert("Preencha a descrição e os preços de todas as variações.");
    return;
  }

  const id = document.getElementById("prod-id").value;
  const dados = {
    nome: document.getElementById("prod-nome").value.trim(),
    categoria: selectCategoria.value,
    variacoes,
    ativo: document.getElementById("prod-ativo").checked,
    atualizado_em: serverTimestamp()
  };

  fecharModal();

  try {
    if (id) {
      // Atualiza com o array variacoes e limpa campos legados da raiz do documento
      await updateDoc(doc(db, "produtos", id), {
        ...dados,
        preco_filial_1: deleteField(),
        preco_filial_2: deleteField()
      });
    } else {
      await addDoc(collection(db, "produtos"), dados);
    }
  } catch (error) {
    console.error("Erro ao salvar produto:", error);
    alert("Não foi possível salvar. Verifique se você está logado como administrador.");
  }
});