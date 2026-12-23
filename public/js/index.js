import { db } from "./firebase-config.js";
import { protegerRota, iniciarMonitoramentoRede, fazerLogout } from "./auth-guard.js";
import { collection, doc, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const CATEGORIAS_PADRAO = [
  "Cervejas",
  "Refrigerantes",
  "Destilados",
  "Águas e Sucos",
  "Outros"
];

// Estado da tela
let produtos = [];
let categorias = [...CATEGORIAS_PADRAO];
let filialAtual = localStorage.getItem("filial_selecionada") || "1";
let categoriaAtual = "Todas";

// Elementos do DOM
const listaEl = document.getElementById("lista-produtos");
const contadorEl = document.getElementById("contador-resultados");
const buscaInput = document.getElementById("busca-input");
const btnLimparBusca = document.getElementById("btn-limpar-busca");
const btnAdmin = document.getElementById("btn-admin");
const categoriasBarEl = document.getElementById("categorias-bar");

iniciarMonitoramentoRede();
document.getElementById("btn-sair").addEventListener("click", fazerLogout);

// Protege a página e libera o botão Admin apenas se for o chefe
protegerRota("balcao", (user, isChefe) => {
  if (isChefe) {
    btnAdmin.classList.remove("hidden");
  }
  iniciarEscutaCategorias();
  iniciarEscutaEmTempoReal();
});

// Escuta categorias em tempo real (1 leitura no documento configuracoes/categorias)
function iniciarEscutaCategorias() {
  const categoriasRef = doc(db, "configuracoes", "categorias");

  onSnapshot(categoriasRef, (docSnap) => {
    if (docSnap.exists() && Array.isArray(docSnap.data().lista)) {
      categorias = docSnap.data().lista;
    } else {
      categorias = [...CATEGORIAS_PADRAO];
    }

    // Se a categoria selecionada no momento foi excluída pelo chefe, volta para "Todas"
    if (categoriaAtual !== "Todas" && !categorias.includes(categoriaAtual)) {
      categoriaAtual = "Todas";
      renderizarProdutos();
    }

    renderizarBotoesCategorias();
  }, (error) => {
    console.error("Erro ao carregar categorias:", error);
    renderizarBotoesCategorias();
  });
}

function renderizarBotoesCategorias() {
  const todasOpcoes = ["Todas", ...categorias];

  categoriasBarEl.innerHTML = todasOpcoes.map((cat) => {
    const ativo = cat === categoriaAtual;
    const classes = ativo
      ? "cat-btn shrink-0 px-3 py-1.5 rounded-full bg-blue-600 text-white transition"
      : "cat-btn shrink-0 px-3 py-1.5 rounded-full bg-slate-800 text-slate-300 hover:text-white transition";

    return `<button type="button" data-cat="${escaparHTML(cat)}" class="${classes}">${escaparHTML(cat)}</button>`;
  }).join("");
}

// Delegação de clique para os botões dinâmicos de categoria
categoriasBarEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-cat]");
  if (!btn) return;

  categoriaAtual = btn.dataset.cat;
  renderizarBotoesCategorias();
  renderizarProdutos();
});

// Escuta alterações nos produtos em tempo real (e lê do cache se estiver offline)
function iniciarEscutaEmTempoReal() {
  const q = query(collection(db, "produtos"), orderBy("nome"));

  onSnapshot(q, (snapshot) => {
    produtos = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));
    renderizarProdutos();
  }, (error) => {
    console.error("Erro ao ler produtos:", error);
    contadorEl.textContent = "Erro ao carregar dados. Verifique sua conexão.";
  });
}

// Retrocompatibilidade: converte produtos antigos sem array variacoes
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

// Retorna o preço numérico da variação para a filial selecionada
function obterPrecoFilial(variacao, filial) {
  const bruto = filial === "1" ? variacao.preco_filial_1 : variacao.preco_filial_2;
  const valor = Number(bruto);
  return Number.isFinite(valor) ? valor : 0;
}

// Retorna apenas as variações com preço > 0 na filial selecionada
function obterVariacoesVisiveis(produto, filial) {
  return obterVariacoesProduto(produto).filter((v) => obterPrecoFilial(v, filial) > 0);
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

function formatarData(timestamp) {
  if (!timestamp || !timestamp.toDate) return "Recente";
  const d = timestamp.toDate();
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) +
    " às " +
    d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function limparTodosFiltros() {
  buscaInput.value = "";
  btnLimparBusca.classList.add("hidden");
  categoriaAtual = "Todas";
  renderizarBotoesCategorias();
  renderizarProdutos();
}

function renderizarProdutos() {
  const termo = normalizar(buscaInput.value.trim());

  // Mantém apenas produtos ativos que possuam ao menos 1 variação com preço > 0 na filial atual
  const produtosDaFilial = produtos
    .filter((p) => p.ativo !== false)
    .map((p) => ({
      produto: p,
      variacoesVisiveis: obterVariacoesVisiveis(p, filialAtual)
    }))
    .filter((item) => item.variacoesVisiveis.length > 0);

  const filtrados = produtosDaFilial.filter(({ produto, variacoesVisiveis }) => {
    const catProduto = (produto.categoria || "Outros").trim();
    const bateCategoria = categoriaAtual === "Todas" || catProduto === categoriaAtual;
    if (!bateCategoria) return false;

    if (!termo) return true;

    const bateNome = normalizar(produto.nome).includes(termo);
    const bateVariacao = variacoesVisiveis.some((v) => normalizar(v.descricao).includes(termo));

    return bateNome || bateVariacao;
  });

  const detalheCategoria = categoriaAtual !== "Todas" ? ` • ${categoriaAtual}` : "";
  const detalheFilial = ` • Filial ${filialAtual}`;

  contadorEl.textContent = `${filtrados.length} de ${produtosDaFilial.length} produto(s)${detalheCategoria}${detalheFilial}`;

  const temFiltroAtivo = termo.length > 0 || categoriaAtual !== "Todas";

  if (filtrados.length === 0) {
    const mensagemVazio = produtosDaFilial.length === 0
      ? `Nenhum produto disponível na Filial ${filialAtual} no momento.`
      : "Nenhum produto encontrado para este filtro.";

    listaEl.innerHTML = `
      <div class="bg-white rounded-xl p-8 text-center border border-slate-200 text-slate-500">
        <p>${mensagemVazio}</p>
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

  listaEl.innerHTML = filtrados.map(({ produto: p, variacoesVisiveis }) => {
    return `
      <article class="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
        <!-- Topo do Card: Nome, Categoria e Última Atualização -->
        <div>
          <h2 class="font-bold text-slate-800 text-base leading-snug break-words">
            ${escaparHTML(p.nome)}
          </h2>
          <div class="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-500">
            <span class="px-2 py-0.5 rounded-md bg-slate-100 font-medium text-slate-600">
              ${escaparHTML(p.categoria || "Outros")}
            </span>
            <span>Atualizado: ${formatarData(p.atualizado_em)}</span>
          </div>
        </div>

        <!-- Lista Vertical Compacta de Variações Disponíveis na Filial -->
        <div class="mt-3 pt-2.5 border-t border-slate-100 divide-y divide-slate-100">
          ${variacoesVisiveis.map((v) => {
            const valor = obterPrecoFilial(v, filialAtual);
            const precoBRL = valor.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL"
            });

            return `
              <div class="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <span class="text-sm font-medium text-slate-700 break-words">
                  ${escaparHTML(v.descricao)}
                </span>
                <span class="text-base sm:text-lg font-extrabold text-emerald-600 shrink-0">
                  ${precoBRL}
                </span>
              </div>
            `;
          }).join("")}
        </div>
      </article>
    `;
  }).join("");
}

// Delegação de clique para limpar filtros no estado vazio
listaEl.addEventListener("click", (e) => {
  if (e.target.closest("#btn-limpar-filtros")) {
    limparTodosFiltros();
  }
});

// Eventos de Busca
buscaInput.addEventListener("input", () => {
  btnLimparBusca.classList.toggle("hidden", buscaInput.value.length === 0);
  renderizarProdutos();
});

btnLimparBusca.addEventListener("click", () => {
  buscaInput.value = "";
  btnLimparBusca.classList.add("hidden");
  buscaInput.focus();
  renderizarProdutos();
});

// Eventos de Troca de Filial
const botoesFilial = document.querySelectorAll(".filial-btn");
function atualizarVisualFilial() {
  botoesFilial.forEach((btn) => {
    const ativo = btn.dataset.filial === filialAtual;
    btn.className = ativo
      ? "filial-btn py-2 rounded-lg font-bold text-sm transition bg-blue-600 text-white shadow-sm"
      : "filial-btn py-2 rounded-lg font-bold text-sm transition text-slate-300 hover:text-white";
  });
}
atualizarVisualFilial();

botoesFilial.forEach((btn) => {
  btn.addEventListener("click", () => {
    filialAtual = btn.dataset.filial;
    localStorage.setItem("filial_selecionada", filialAtual);
    atualizarVisualFilial();
    renderizarProdutos();
  });
});