# Salão das Estrelas · Protótipo v2

Protótipo **funcional e responsivo** do sistema web do Salão das Estrelas (Alda Sidonio): área das clientes + painel da dona, com o novo visual aprovado.
Funciona com **dados fictícios** salvos no navegador, para apresentar à cliente antes do back-end.

---

## 1. Como rodar

Precisa do **Node.js 20 ou mais novo** instalado ([nodejs.org](https://nodejs.org)).

```bash
npm install        # só na primeira vez: baixa o Vite e o Chart.js
npm run dev        # abre o site em http://localhost:5173
```

O navegador abre sozinho na área da cliente. Cada vez que você salva um arquivo, a página atualiza na hora.

> O Live Server não é mais necessário: o `npm run dev` do Vite faz o mesmo papel, e melhor.

| Onde | Endereço | Login de demonstração |
|---|---|---|
| Área da cliente | `/cliente/inicio.html` | WhatsApp `(91) 99999-0001` · senha `estrela1` |
| Painel da dona | `/painel/entrar.html` | usuário `alda` · senha `estrelas` |

Para recomeçar do zero: **Painel → Configurações → Restaurar dados de demonstração**.

### Testar no celular sem publicar

```bash
npm run dev -- --host
```

O terminal mostra um endereço `Network: http://192.168.x.x:5173`. Abra esse endereço no celular, que precisa estar no mesmo Wi-Fi. Se não abrir, permita o Node no Firewall do Windows (redes privadas).

### Outros comandos

```bash
npm run build      # gera a versão final otimizada na pasta dist/
npm run preview    # abre a versão final para conferir antes de publicar
```

---

## 2. Roteiro para apresentar à cliente

1. **Início**: título editorial, carrossel (tocar na arte abre o agendamento do combo), combos e promoções, serviços com o **valor inicial**, portfólio, endereço.
2. **Cadastro**: uma pergunta por tela, tipo de cabelo escolhido pela foto, senha com olho e medidor de força, "manter conectada".
3. **Agendar**: serviços → **calendário** com dias livres, quase lotados e fechados → horários de manhã e de tarde com o término → **resumo com cada adicional por característica** → enviar.
4. **Aviso em tempo real**: abra o **painel numa aba** e o **site da cliente em outra**. Quando a cliente pedir um horário (ou uma nova senha), o painel toca um som e mostra o aviso.
5. **Solicitações**: confirmar, depois **Avisar no WhatsApp** com a mensagem pronta. Pedidos de senha, depois **Enviar link**.
6. **Esqueci a senha**: a cliente pede, a dona envia o link e a cliente cria a própria senha (o link vale 24h e funciona uma vez só).
7. **Resumo, Agenda** (encaixe e bloqueio), **Ficha da cliente** (perfil capilar, foto discreta, histórico).
8. **Financeiro**: lucro comparado com o período anterior, gráficos, "Quanto posso tirar?" e serviços campeões.
9. **Mensagens do WhatsApp**: estilos prontos, etiquetas douradas e prévia no balão.

---

## 3. Estrutura de pastas

```
salao-das-estrelas/
├── public/                         ← vai para o site sem alteração
│   ├── img/  fontes/
│   ├── manifest.json  manifest-painel.json   (app instalável)
│   └── service-worker.js                      (PWA + notificação push)
├── src/
│   ├── paginas/                    ← um .html + um .js por tela
│   │   ├── index.html              (redireciona para a área da cliente)
│   │   ├── cliente/  inicio, entrar, cadastro, agendar, meus-horarios,
│   │   │             portfolio, esqueci-senha, nova-senha
│   │   └── painel/   entrar, resumo, agenda, solicitacoes, clientes, cliente,
│   │                 financeiro, servicos, carrossel, portfolio, mensagens, configuracoes
│   ├── componentes/                ← peças reutilizáveis de tela
│   │   ├── comum/    dialogos (modal, toast), calendario, graficos, icones,
│   │   │             midia (fotos, WhatsApp), selos, senha
│   │   ├── cliente/  layout
│   │   └── painel/   layout, modais-agendamento, form-cliente, editor-mensagem
│   ├── servicos/api.js             ← ★ ÚNICA porta de entrada dos dados
│   ├── regras/                     ← regras de negócio (vão também pro back-end)
│   │   ├── precos.js  agenda.js  financeiro.js  mensagens.js  rotulos.js
│   ├── utils/                      ← funções genéricas
│   │   ├── datas.js  formatacao.js  seguranca.js  caminhos.js
│   ├── estilos/  base.css  cliente.css  painel.css
│   └── prototipo/                  ← SOME quando o back-end chegar
│       ├── armazenamento.js  dados-ficticios.js
├── .github/workflows/publicar.yml  ← publica no GitHub Pages sozinho
├── vite.config.js  package.json  .gitignore
└── README.md
```

**Como achar as coisas:** "Onde está o calendário?" → `componentes/comum/calendario.js`. "Onde está a regra do preço?" → `regras/precos.js`. "Onde está a tela de agendar?" → `paginas/cliente/agendar.html` + `agendar.js`.

---

## 4. Como as partes conversam

```
paginas/cliente/agendar.js   ── desenha a tela e reage aos cliques
        │ usa
        ├── componentes/…     (calendário, modal, ícones…)
        └── servicos/api.js   ── única porta dos dados
                │
                ├── HOJE:   prototipo/armazenamento.js → localStorage
                └── DEPOIS: fetch("/api/...") → back-end Node.js → MySQL (Aiven) + fotos (Supabase)
                │
                └── regras/   (preço, horários, financeiro: o mesmo código vai para o back-end)
```

**Regra de ouro:** nenhuma tela mexe nos dados diretamente. Quando a dona aprovar, a gente troca o conteúdo das funções do `api.js` por `fetch()`, apaga a pasta `prototipo/` e as telas continuam iguais.

### O que o Vite faz

- **Servidor de desenvolvimento** (`npm run dev`), que recarrega a página sozinho.
- **Junta e otimiza** o código para publicar (`npm run build` → pasta `dist/`).
- **Resolve o `import`** de bibliotecas do npm, como o Chart.js.
- **`import.meta.env.BASE_URL`**: o endereço base do site. Por isso os links funcionam no computador e no GitHub Pages (`utils/caminhos.js`).

### O que mudou da v1

| Antes | Agora |
|---|---|
| Live Server | Vite (`npm run dev`) |
| Tudo solto em `js/` | `paginas/`, `componentes/`, `servicos/`, `regras/`, `utils/`, `prototipo/` |
| `regras.js` gigante | `precos`, `agenda`, `financeiro`, `mensagens`, `rotulos` |
| Campo de data do navegador | Calendário próprio (`componentes/comum/calendario.js`) |
| Gráficos de barras em CSS | Chart.js (linha, rosca, mini gráfico) |
| Mensagens com `{nome}` | Editor com etiquetas douradas + estilos prontos + prévia |
| Senha gerada pela dona | Link para a cliente criar a própria senha |
| Foto do cabelo como "foto de perfil" | Foto discreta, só a dona vê |

---

## 5. Segurança: o que é só do protótipo

| No protótipo | No sistema real |
|---|---|
| Senha guardada em texto | **Hash bcrypt** |
| "Sessão" no localStorage | Cookie **HttpOnly + Secure + SameSite** (validade longa se "manter conectada") |
| `exigirDona()` no navegador | O **back-end** recusa qualquer rota do painel sem sessão da dona |
| Token do link de senha guardado em texto | Token guardado como **hash**, com validade e uso único conferidos no servidor |
| Validação no `api.js` | Validação com **zod** no servidor |

**O que já está certo e continua:**
- `esc()` em todo texto digitado antes de virar HTML (proteção contra **XSS**).
- O login e o "esqueci a senha" não revelam se um número tem cadastro.
- O redirecionamento depois do login só aceita páginas do próprio site.
- A senha não pode ser o telefone, a data de nascimento ou sequências óbvias.
- As fotos são reduzidas no celular antes de salvar.
- As fontes e o Chart.js ficam no projeto: nada da cliente é enviado a terceiros.

---

## 6. Publicar no GitHub Pages

1. Crie o repositório no GitHub e envie o projeto (o `.gitignore` já deixa `node_modules/` e `dist/` de fora).
2. No repositório: **Settings → Pages → Source: GitHub Actions**.
3. Pronto: a cada `git push` na `main`, o arquivo `.github/workflows/publicar.yml` gera e publica o site sozinho em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

No GitHub Pages o site tem HTTPS, então dá para **instalar como app** e **ativar notificações** no celular.

---

## 7. Personalizar

- **Cores**: `src/estilos/base.css`, bloco `:root`. Os temas da cliente e do painel ficam no topo de `cliente.css` e `painel.css`.
- **Logo**: `public/img/emblema.png`. Ícones do app em `public/img/icones/`.
- **Carrossel, portfólio e fotos dos tipos de cabelo**: pelo painel.
- **Textos das mensagens**: Painel → Mensagens do WhatsApp. Os modelos prontos ficam em `src/regras/mensagens.js`.

---

## 8. Pendências para confirmar com a dona

- [ ] O adicional por característica também **aumenta a duração**? (o campo "+ min" já existe)
- [ ] **Endereço**, ponto de referência e link do Google Maps
- [ ] **WhatsApp** real do salão (hoje fictício)
- [ ] Fotos reais dos **4 tipos de cabelo** e do **portfólio**
- [ ] Lista real de **serviços, valores, adicionais e durações**
- [ ] Revisar os **textos das mensagens**
- [ ] Prazo em que o pedido **segura o horário** (hoje 24h)
- [ ] **Percentual de retirada** e forma da **reserva de produtos**
