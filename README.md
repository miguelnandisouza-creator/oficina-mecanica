# 🔧 Sistema de Gestão para Oficina Mecânica

Sistema web para oficinas (carros, motos, caminhões e utilitários): ficha de entrada, quadro Kanban,
execução do serviço, ordens de serviço, financeiro, dashboard, área do cliente e rádio da oficina.

Feito com **React + Vite + TypeScript**, **Tailwind CSS**, **React Router**, **Supabase** (banco de dados
na nuvem, com login e tempo real), **Recharts** (gráficos) e **dnd-kit** (arrastar e soltar).

---

## 🗄️ Preparar o banco de dados (Supabase): só na primeira vez

1. Entre no seu projeto em [supabase.com](https://supabase.com).
2. No menu da esquerda, abra **SQL Editor → New query**.
3. Abra o arquivo [supabase/schema.sql](supabase/schema.sql) deste projeto, copie **tudo**, cole lá
   e clique em **Run**. Isso cria as tabelas, as regras de segurança e os 5 usuários de teste.
   (Pode rodar de novo sem medo: ele não apaga dados.)
4. Em **Project Settings → Data API** copie a **Project URL** (algo como `https://abcd.supabase.co`).
   Em **Project Settings → API Keys** copie a chave **publishable** (`sb_publishable_...`).
5. Na pasta do projeto, copie o arquivo `.env.exemplo` com o nome `.env` e preencha:

   ```
   VITE_SUPABASE_URL=https://abcd.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...
   ```

> 🔒 **Nunca** coloque a chave **secret** (`sb_secret_...`) no `.env` nem em lugar nenhum do projeto:
> ela dá acesso total ao banco. O `.env` não vai para o GitHub (está no `.gitignore`).

---

## ▶️ Como rodar o projeto

Você precisa ter o **Node.js** instalado (versão 20 ou mais nova).

1. Abra o terminal na pasta do projeto (no VS Code: menu **Terminal → Novo Terminal**).
2. Instale as dependências (só na primeira vez):

   ```bash
   npm install
   ```

3. Ligue o sistema:

   ```bash
   npm run dev
   ```

4. Abra no navegador o endereço que aparecer, normalmente **http://localhost:5173**.

Para desligar, clique no terminal e aperte **Ctrl + C**.

> 📱 **Testar no celular:** com o `npm run dev` rodando, o terminal mostra também um endereço
> "Network" (ex.: `http://192.168.0.10:5173`). Abra esse endereço no celular conectado ao mesmo Wi-Fi.
> Como os dados ficam no Supabase, todos os aparelhos veem as mesmas informações, em tempo real.

Outros comandos:

| Comando | O que faz |
|---|---|
| `npm run build` | Confere se há erros e gera a versão final na pasta `dist/` |
| `npm run preview` | Abre a versão final gerada pelo build |

---

## 👤 Usuários de teste

Todos com a senha **`1234`**. Na tela de login também há botões de acesso rápido.

| Usuário | Nome | Perfil | O que vê |
|---|---|---|---|
| `recepcao` | Recepção | Mecânico | Meus veículos, nova ficha, quadro |
| `mecanico1` | João | Mecânico | Meus veículos, nova ficha, quadro |
| `mecanico2` | Pedro | Mecânico | Meus veículos, nova ficha, quadro |
| `financeiro` | Financeiro | Financeiro | Ordens de serviço (com valores), quadro |
| `gerente` | Gerente | Gerência | **Tudo**: dashboard, cadastros, histórico e as telas dos outros perfis |

No primeiro login (banco vazio), o sistema carrega sozinho os **dados de exemplo**: 15 veículos
espalhados pelas etapas, 45 OS pagas nos últimos 30 dias, 16 serviços no catálogo e 20 peças.
Para recomeçar do zero com os exemplos, a gerência usa **"Carregar dados de exemplo"** em
**Cadastros → Oficina** (isso apaga tudo, menos os usuários).

Os usuários são guardados no **Supabase Auth** (a senha fica criptografada). O login `joao` vira,
por dentro, o e-mail `joao@oficina.app`; ninguém precisa saber disso. Novos usuários e trocas de
senha são feitos pela gerência em **Cadastros → Usuários**.

---

## 🔄 Como a oficina funciona no sistema

1. O mecânico preenche a **ficha de entrada**, e o cartão aparece sozinho na coluna **Entrada**.
2. Os botões de ação movem o cartão: *Iniciar diagnóstico → Enviar orçamento → Iniciar serviço →
   (Pausar / Aguardando peça) → Finalizar → Teste OK → Entregar*.
3. A **OS** é criada sozinha (ao enviar o orçamento, iniciar o serviço ou registrar o primeiro serviço/peça).
4. Serviços e peças que o mecânico registra vão para a OS. **As peças baixam o estoque na hora.**
5. O mecânico **não vê valores**. O **financeiro** completa preços, mão de obra e desconto, e marca como paga.
6. O cliente acompanha tudo pelo link `/acompanhar/CÓDIGO` e pode **aprovar ou recusar** o orçamento.
7. Só a **gerência** pode arrastar cartões no quadro manualmente.

---

## 📁 O que tem em cada pasta

```
projeto mecanica/
├─ index.html            ← página base (o React é "encaixado" aqui)
├─ package.json          ← lista de bibliotecas e comandos (npm run dev, build…)
├─ vite.config.ts        ← configuração do Vite (servidor de desenvolvimento)
├─ tsconfig.json         ← configuração do TypeScript
├─ .env                  ← endereço e chave PÚBLICA do Supabase (não vai pro GitHub)
├─ supabase/schema.sql   ← cria as tabelas, regras de segurança e usuários no Supabase
└─ src/
   ├─ main.tsx           ← ponto de partida: confere o .env e liga o React
   ├─ App.tsx            ← ROTAS: qual tela abre em cada endereço e quem pode ver
   ├─ index.css          ← estilos globais, cores laranja, tema escuro, impressão
   │
   ├─ data/              ← ⭐ CAMADA DE DADOS (a única que fala com o banco)
   │  ├─ index.ts        ← "porta de entrada": as telas importam tudo daqui
   │  ├─ supabase.ts     ← conexão com o Supabase
   │  ├─ tipos.ts        ← formato de cada informação (Veículo, OS, Cartão…)
   │  ├─ reativo.ts      ← useDados(): faz a tela se atualizar sozinha
   │  ├─ kanban.ts       ← etapas, botões de ação e movimentação dos cartões
   │  ├─ fichas.ts       ← criar ficha de entrada (e o cartão)
   │  ├─ execucao.ts     ← funções do mecânico (SEM valores)
   │  ├─ ordens.ts       ← funções do financeiro (COM valores)
   │  ├─ acompanhamento.ts ← área pública do cliente
   │  ├─ dashboard.ts    ← cálculos do dashboard
   │  ├─ estoque.ts, catalogo.ts, usuarios.ts, oficina.ts, veiculos.ts, historico.ts
   │  └─ seed.ts         ← dados de exemplo
   │
   ├─ contextos/         ← "memória global": login (Auth), tema claro/escuro, rádio
   ├─ componentes/       ← peças reutilizáveis: layout/menu, quadro Kanban, mapa de
   │                       avarias, assinatura, fotos, player do rádio…
   ├─ paginas/           ← as telas, separadas por perfil
   │  ├─ Login.tsx, Quadro.tsx, QuadroTV.tsx
   │  ├─ mecanico/       ← Meus veículos, Nova ficha, Execução
   │  ├─ financeiro/     ← Lista de OS, Detalhe da OS, Impressão
   │  ├─ gerencia/       ← Dashboard, Cadastros, Histórico
   │  └─ publico/        ← Acompanhar (área do cliente, sem login)
   └─ utils/             ← funções auxiliares (formatar R$ e datas, comprimir foto…)
```

---

## 🎧 Spotify no rodapé (opcional)

O player do rodapé tem uma chave **📻 / 🎧**: rádio local (músicas do computador) ou **Spotify**.
No modo Spotify o sistema vira um "aparelho" do Spotify: dá para escolher playlists, buscar
músicas, ou puxar para o computador o que está tocando no celular. **Exige Spotify Premium.**

1. Entre em [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) com sua conta
   Spotify e clique em **Create app**.
2. Preencha nome e descrição. Em **Redirect URIs** adicione os dois endereços:
   - `https://oficina-mecanica-inky.vercel.app/spotify-retorno`
   - `http://127.0.0.1:5173/spotify-retorno`
3. Em **Which API/SDKs are you planning to use?** marque **Web API** e **Web Playback SDK**. Salve.
4. Copie o **Client ID** e coloque no `.env` (e na Vercel, como variável **Config**):
   `VITE_SPOTIFY_CLIENT_ID=...`. **Não** é preciso o "Client secret".
5. O app começa em "modo de desenvolvimento": só funcionam as contas cadastradas em
   **User Management** (cadastre o e-mail de cada conta Spotify que vai usar).

> No seu computador, abra o sistema por **http://127.0.0.1:5173** (não `localhost`), senão o
> Spotify recusa o login.

> ⚖️ Pelas regras do Spotify, contas pessoais são para uso pessoal, não para música ambiente para
> clientes num estabelecimento comercial.

---

## 🔒 Segurança

- Só quem tem login (e está **ativo**) consegue ler ou gravar dados: isso é garantido pelo
  próprio Supabase, com regras **RLS** (Row Level Security).
- A página do cliente (`/acompanhar/CÓDIGO`) não tem login: ela usa duas funções do banco
  (`obter_acompanhamento` e `responder_orcamento`) que só mostram **aquele** veículo, pelo código.
- A baixa de estoque é feita no servidor (`ajustar_estoque`), então dois mecânicos pegando a mesma
  peça ao mesmo tempo nunca deixam o estoque negativo.
- Só a gerência cria/altera usuários e apaga os dados (as funções do banco conferem o perfil).

**Limite conhecido:** esconder os valores do **mecânico** é feito pelas telas e pelas funções de
`src/data/` (elas nem pedem as colunas de preço ao banco). Mas um mecânico com conhecimento técnico,
usando o próprio login, conseguiria consultar os preços direto na API. Se isso for importante, o
próximo passo é separar os preços numa tabela que só financeiro e gerência podem ler (RLS por perfil).

---

## 🧭 Próximos passos sugeridos

- Publicar o sistema na internet (ex.: Vercel ou Netlify), colocando as duas variáveis do `.env`
  nas configurações do site, para o link do cliente funcionar fora do Wi-Fi da oficina.
- Guardar as fotos no **Supabase Storage** em vez de dentro do banco (fica mais leve).
- RLS por perfil para os preços (veja "Limite conhecido" acima).
