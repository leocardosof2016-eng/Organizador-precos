import { auth } from "./firebase-config.js";
import { protegerRota } from "./auth-guard.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const container = document.getElementById("login-container");
const form = document.getElementById("login-form");
const erroEl = document.getElementById("login-erro");
const btnEntrar = document.getElementById("btn-entrar");

// Se já estiver logado, redireciona para index.html; senão, exibe o formulário
protegerRota("login", () => {
  container.classList.remove("hidden");
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  erroEl.classList.add("hidden");
  btnEntrar.disabled = true;
  btnEntrar.textContent = "Entrando...";

  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;

  try {
    await signInWithEmailAndPassword(auth, email, senha);
    window.location.replace("./index.html");
  } catch (error) {
    console.error("Erro no login:", error.code);
    erroEl.textContent =
      error.code === "auth/network-request-failed"
        ? "Sem conexão com a internet para o primeiro acesso."
        : "E-mail ou senha incorretos.";
    erroEl.classList.remove("hidden");
    btnEntrar.disabled = false;
    btnEntrar.textContent = "Entrar";
  }
});