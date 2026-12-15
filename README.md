# Organizador-precos
Aplicação web progressiva (PWA) mobile-first para gerenciar e consultar a tabela de preços de uma distribuidora de bebidas.

Estrutura Plaintext
distribuidora-precos/
├── README.md
├── node_modules/
│    └──(...)
├── package.json
├── package-lock.json
├── tailwind.config.js
├── src/
│   └── input.css
└── public/
    ├── css/
    │   └── output.css          # Gerado automaticamente pelo Tailwind CLI
    ├── js/
    │   ├── firebase-config.js  # Conexão Firebase + Persistência Offline
    │   ├── auth-guard.js       # Proteção de rotas, rede e Service Worker
    │   ├── login.js            # Lógica da tela de login
    │   ├── index.js            # Lógica da consulta de preços (balcão)
    │   └── admin.js            # Lógica do CRUD administrativo (chefe)
    ├── login.html
    ├── index.html
    ├── admin.html
    ├── manifest.json
    └── sw.js