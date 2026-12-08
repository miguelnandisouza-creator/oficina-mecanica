# 🔧 Sistema de Gestão para Oficina Mecânica

Sistema web para oficinas (carros, motos, caminhões e utilitários): ficha de entrada, quadro Kanban,
execução do serviço, ordens de serviço, financeiro, dashboard, área do cliente e rádio da oficina.

Feito com **React + Vite + TypeScript**, **Tailwind CSS**, **React Router**, **Dexie** (banco local no
navegador), **Recharts** (gráficos) e **dnd-kit** (arrastar e soltar).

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
> Mas atenção à limitação do banco local, explicada mais abaixo.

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

Na primeira vez que o sistema abre, ele carrega sozinho os **dados de exemplo**: 15 veículos
espalhados pelas etapas, 45 OS pagas nos últimos 30 dias, 16 serviços no catálogo e 20 peças.
Para recomeçar do zero com os exemplos, use **"Carregar dados de exemplo"** na tela de login ou em
**Cadastros → Oficina** (isso apaga tudo).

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
└─ src/
   ├─ main.tsx           ← ponto de partida: prepara o banco e liga o React
   ├─ App.tsx            ← ROTAS: qual tela abre em cada endereço e quem pode ver
   ├─ index.css          ← estilos globais, cores laranja, tema escuro, impressão
   │
   ├─ data/              ← ⭐ CAMADA DE DADOS (a única que fala com o banco)
   │  ├─ index.ts        ← "porta de entrada": as telas importam tudo daqui
   │  ├─ db.ts           ← definição do banco Dexie (tabelas)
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

## ⚠️ Limitação importante do banco local

O Dexie guarda os dados **dentro do navegador** de quem está usando. Isso é ótimo para testar sem
criar conta em nada, mas significa que **cada navegador tem o seu próprio banco**:

- o celular do mecânico, o computador do financeiro e a TV **não compartilham** os dados entre si;
- o link de acompanhamento só mostra o veículo **no mesmo navegador** onde ele foi cadastrado,
  então no celular do cliente ele aparece como "Link não encontrado";
- limpar os dados do navegador apaga tudo.

Abas diferentes do **mesmo** navegador se atualizam entre si (dá para abrir o Modo TV numa aba e
mexer no sistema em outra). Para uso real, com vários aparelhos, é preciso um banco na nuvem,
como o Supabase. Veja abaixo.

A segurança dos perfis também é só "de tela": como tudo roda no navegador, alguém com conhecimento
técnico conseguiria ver os dados pelo console. Com o Supabase, as regras de acesso (RLS) passam a ser
garantidas pelo servidor.

---

## ☁️ Como trocar o banco local pelo Supabase

O sistema foi feito para essa troca ser simples: **as telas nunca falam com o banco**, só com as
funções de `src/data/`. Então a troca acontece **só nessa pasta**.

1. **Crie um projeto** em [supabase.com](https://supabase.com) (tem plano gratuito).
2. **Crie as tabelas** no editor SQL do Supabase, espelhando `src/data/tipos.ts`
   (`usuarios`, `clientes`, `veiculos`, `fichas`, `cartoes`, `ordens`, `itens_servico`, `itens_peca`,
   `catalogo`, `pecas`, `oficina`, `historico`).
3. **Instale a biblioteca:** `npm install @supabase/supabase-js`
4. **Crie `src/data/supabase.ts`** com a conexão:

   ```ts
   import { createClient } from '@supabase/supabase-js'
   export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
   ```

   e um arquivo `.env` na raiz com `VITE_SUPABASE_URL=...` e `VITE_SUPABASE_ANON_KEY=...`.
5. **Reescreva cada função** de `src/data/` trocando o Dexie pelo Supabase, mantendo o mesmo nome e
   o mesmo formato de resposta. Exemplo:

   ```ts
   // Antes (Dexie)
   export async function listarPecas() {
     return db.pecas.orderBy('nome').toArray()
   }
   // Depois (Supabase)
   export async function listarPecas() {
     const { data, error } = await supabase.from('pecas').select('*').order('nome')
     if (error) throw error
     return data
   }
   ```

6. **Reescreva `reativo.ts`** (o `useDados`) para buscar os dados e escutar mudanças em tempo real
   com `supabase.channel(...).on('postgres_changes', ...)`.
7. **Login:** troque `usuarios.ts` pelo Supabase Auth e crie **regras RLS** (ex.: o mecânico não
   pode ler a coluna de preços; a página de acompanhamento só lê pelo código).
8. **Funções com várias etapas** (como `executarAcao` ou `adicionarPecaExecucao`, que mexem em várias
   tabelas ao mesmo tempo) ficam melhores como *funções no banco* (RPC do Supabase), para não ficarem
   pela metade se a internet cair.

Nenhum arquivo de `paginas/` ou `componentes/` precisa mudar.
