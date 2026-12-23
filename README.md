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


V1.1 (ok)
- Admin deve ter a possibilidade de definir as categorias dentro do site.
- Itens multivalorados. Ex: cerveja marca Tal -> Preço unitário, preço p/pacote...
    └── Informações devem ficar guardadas em um único item dentro do array do Firestore, permitindo a visualizações de múltiplas informações com uma única leitura por documento.

V1.2 (ok)
- Filtros de busca e categoria no admin.html

V1.3
- Existem produtos que são vendidos em apenas uma filial. Sendo assim, os produtos devem possuir a possibilidade de serem inativados individualmente por filial. Uma alternativa seria alterar a leitura do sistema para não mostrar produtos que estiverem com preços = 0,00 em cada filial. Ex: Produto X custa 5,00 na filial 1 e 0,00 na filial 2. O produto X vai aparecer normalmente na filial 1, mas não vai aparecer na filial 2. Essa leitura deve ser feita pra cada variação do produto.
--> Futuramente, esse sistema pode evoluir para uma versão diferente e que não exija reescrita do preço sempre que um produto for reativado.

V1.4
- Destaque na tela do balcão se algum produto tiver sido atualizado desde a última sessão. Por exemplo, os últimos produtos alterados após a data da última sessão podem ficar na parte de cima da visualização e com uma tag para identificar de produto recentemente atualizado.

V1.5
- Deveria ser possível editar os nomes das categorias sem precisar excluí-las.



Pós-Implantação -> Por ordem de prioridade e simplicidade
V1.6
- Seção reservada para alocar o valor de produtos com descontos para clientes específicos.
    └── Os produtos com desconto devem estar destacados de alguma forma (seja uma legenda, ou cor diferente)
    └── Deve funcionar alocando apenas os valores dos produtos diferentes. Os outros produtos devem aparecer normalmente.

V2.0 em diante (Pós-implantação)
- Sistema de notificação sempre que o preço de um produto for modificado (notificações push)
- O painel administrativo deve conter uma seção que permite ao adm alterar as credenciais das contas dos funcionários (uma opção mais fácil em comparação à gestão feita diretamente pelo Firebase Console).
- Ativação/inativação de produto por filial sem zerar o preço

