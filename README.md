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


Possíveis mudanças futuras:
- Seção reservada para alocar o valor de produtos com descontos para clientes específicos.
    └── Os produtos com desconto devem estar destacados de alguma forma (seja uma legenda, ou cor diferente)
    └── Deve funcionar alocando apenas os valores dos produtos diferentes. Os outros produtos devem aparecer normalmente.
- Ao deletar uma categoria, todos os produtos presentes naquela categoria devem ser excluídos ou restringidos à ficarem invisíveis ao balcão até serem alocados numa categoria existente.

V1.1
- Admin deve ter a possibilidade de definir as categorias dentro do site.
- Itens multivalorados. Ex: cerveja marca Tal -> Preço unitário, preço p/pacote...
    └── Informações devem ficar guardadas em um único item dentro do array do Firestore, permitindo a visualizações de múltiplas informações com uma única leitura por documento.


