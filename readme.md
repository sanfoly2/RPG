# ⚔️ Épicos RPG — Foly Games

RPG de ação multiplayer online com classes (**Mago**, **Tank** e **Arqueiro**), **Santuário** (mundo aberto com chat global, minimapa e monstros por zona de poder), **Masmorra em Grupo (1–3 jogadores)**, **Arena 3v3**, sistema de **Amigos**, **Clãs**, **Montarias**, **Asas** e **Forja**.

## 📁 Estrutura do Projeto

```text
.
├── index.html      # Estrutura da página, HUD, modais e carregamento com <script type="module">
├── style.css       # Estilos da interface, barras de vida/mana, chat, minimapa e responsivo mobile
├── game.js         # Motor do jogo, classes, combate, Santuário, Masmorra, Arena e sincronização online
├── server.js       # Servidor Node.js / Express (ranking, amigos, clãs, salas, Santuário e /online/ping)
├── sw.js           # Service Worker para cache PWA (epicos-rpg-v23)
├── models/         # Pasta opcional para modelos 3D (.glb) carregados com caminhos relativos (./models/...)
├── .gitignore      # Arquivos ignorados no Git (node_modules, players_db.json, .env)
└── README.md       # Documentação do repositório
```

## 🚀 Como Rodar Localmente

```bash
npm install
node server.js
```

O servidor iniciará localmente servindo `index.html`, `style.css`, `game.js` e a API online.

## 🌐 Deploy (GitHub Pages / Render / Fly.io)

* Todos os caminhos internos usam `./` (`./style.css`, `./game.js`, `./manifest.json`, `./models/...`), garantindo compatibilidade tanto em subpastas do **GitHub Pages** quanto na raiz de servidores **Node.js** (**Render** ou **Fly.io**).
* O carregamento principal usa `<script type="module" src="./game.js"></script>`.