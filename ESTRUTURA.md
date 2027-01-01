# Estrutura do projeto CEDER

O mapa de onde fica cada coisa. Para o que o app faz e as decisões de
produto, veja o `README.md`; para rodar um teste de cliente, o `EQUIPE.md`.

## Visão geral

```
beatrice/
├── index.html            a página: fontes, ícone e o <div id="raiz">
├── public/icone.svg      o ícone do app
├── src/
│   ├── main.jsx          monta o <App> e importa os estilos (estilos/index.css)
│   ├── App.jsx           o roteador: abas, telas do conjunto, folhas, barra de baixo e a .IA
│   ├── ganchos/          o estado do app (useCDR)
│   ├── nucleo/           a regra de negócio, sem React
│   ├── componentes/      peças de interface reaproveitadas
│   ├── telas/            uma tela (ou folha) por arquivo
│   ├── passos/           as etapas do Acertar conjunto e peças da divisão
│   ├── estilos/          o CSS, em módulos
│   └── marca/            o monograma (PNG de origem da MarcaR)
├── dist/                 a build (gerada; não editar)
├── vite.config.js        build e servidor de desenvolvimento
├── vitest.config.js      testes (arquivos *.teste.*)
└── tsconfig.json         checagem de tipos (npm run checar)
```

Como os dados andam: **`nucleo/`** calcula, **`ganchos/useCDR.js`** guarda o
estado e oferece as `acoes`, **`App.jsx`** monta o objeto `app` (estado +
navegação) e o passa a cada **tela**, que usa **componentes** e **estilos**.

## `src/nucleo/`: a regra de negócio

Funções puras, sem React. O motor de divisão é TypeScript.

| Arquivo / pasta | O que tem |
| --- | --- |
| `motor.ts` | a porta do motor: só reexporta o domínio (`dominio/`) |
| `dominio/` | o motor em si (TS): `regras.ts` (igual, cotas, %, valor, ajuste, dias, horas, uso, presença), `fechamento.ts`, `alocacao.ts`, `consumo.ts`, `custo.ts`, `fatura.ts`, `morador.ts`, `uso.ts`, `explicacao.ts`, `tipos.ts`, `numeros.ts` |
| `traducao/` | do estado guardado ao que o motor lê: `conjunto.js`, `item.js`, `fatura.js`, `morador.js`, `uso.js` |
| `adaptador.js` | reexporta o que as telas usam da tradução |
| `estadoInicial.js` | conjunto, item e lembrete novos |
| `persistencia.js` | o `localStorage`: salvar, listar, migrar versões, apagar tudo |
| `modos.js` | os tipos de conjunto e os presets do uso comum |
| `catalogo.js` | os itens/equipamentos de fábrica e o modelo da despesa avulsa |
| `categorias.js` | as categorias de despesa de cada tipo de conjunto e as criadas pelo grupo |
| `descricaoDoItem.js` | um item em texto: a ficha dele e o que uma edição mudou |
| `ciclos.js` | as despesas recorrentes (faturas) e as regras da calculadora delas |
| `divisaoDaDespesa.js`, `cessao.js` | a parte de cada um numa despesa e quem cede o centavo |
| `acerto.js`, `acertoRapido.js` | quem transfere para quem; o acerto rápido do Início |
| `periodos.js`, `retrato.js` | fechar um período (à mão ou na data) e o retrato guardado dele |
| `votacao.js` | "Você vai ceder?": quem cede num período que fechou sozinho |
| `relatorio.js` | o relatório em texto (base do PDF de período e do JPG) |
| `recibo.js` | o recibo em texto: o que se exporta de uma despesa |
| `resumo.js` | números e listas para as telas (saldos, nomes, datas) |
| `agenda/datas.js`, `agenda/marcacoes.js`, `meses.js`, `quandoFoi.js` | datas da agenda e as marcações |
| `lembretes.js`, `marcacao.js`, `movimentos.js`, `autoria.js` | lembretes, estadia ou falta de cada pessoa, quem entrou e saiu, quem lançou |
| `moedas.js`, `formato.js`, `conta.js`, `precos.js`, `naConta.js`, `lancarEm.js`, `arquivo.js`, `perfil.js`, `limites.js` | utilidades |
| `compartilhar/` | `link.js` (o conjunto dentro de um link) e `qr.js` (QR Code sem dependências) |
| `teste/` | estados de exemplo usados só pelos testes |

## `src/ganchos/`

- `useCDR.js`: o estado inteiro (conjunto aberto, lista de conjuntos, perfil)
  e todas as `acoes` que o mudam e salvam.

## `src/componentes/`: peças reaproveitadas

| Grupo | Arquivos |
| --- | --- |
| Básicos de interface | `Interface.jsx` (dinheiro, Avatar, anel, abas de pasta, aviso flutuante, sino), `Botao`, `Campo`, `CampoData`, `CampoPeriodo`, `EscolhaDeDatas`, `Rotulo`, `Titulo`, `Ficha`, `Pastilha`, `Alerta`, `Ajuda`, `Seletor`, `Segmentado`, `index.js` (reexporta os pequenos) |
| Ícones e marca | `Icone.jsx` (ícones de traço), `IconeDoTipo.jsx` (figuras dos conjuntos), `MarcaR.jsx` (o monograma), `SimboloDoCiclo.jsx` |
| Moldura | `BarraInferior.jsx`, `semBarra.js` (o modal que a esconde), `CabecalhoDoConjunto.jsx`, `Navegacao.jsx`, `TopoDaCriacao.jsx`, `FolhaDeLancamento.jsx` (o modal que sobe), `PerguntaDeCeder.jsx`, `Apresentacao.jsx`, `BarreiraDeErro.jsx` |
| Escolhas | `TecladoDeDivisao.jsx` (as regras e a tecla "único"), `ListaDePessoas.jsx`, `SeletorDePessoas.jsx`, `SeletorDeDia.jsx`, `EscolhaComLapis.jsx`, `Filtro.jsx` (segmentado ou pastilhas), `VerMais.jsx`, `MesDaAgenda.jsx` |
| Lançar | `CalculadoraDoValor.jsx` e `BotaoDaCalculadora.jsx` (a tecla verde de todo campo de número), `RodapeDeLancar.jsx`, `AvisoDeSucesso.jsx`, `ModalQuemCede.jsx` |
| Saldos | `FiguraDoTotal.jsx` (pizza, segmento ou polígono), `LinhaDoSaldo.jsx` |
| Exportar | `ExportarRelatorio.jsx` (PDF, JPG e Compartilhar do relatório de um conjunto e do recibo de uma despesa) |
| Atalho | `BotaoIA.jsx` (a .IA: surgir, arrastar, lixeira; guarda se está ligada) |

## `src/telas/`: as telas

| Área | Arquivos |
| --- | --- |
| Primeira visita | `BoasVindas.jsx` |
| Abas de baixo | `Inicio.jsx`, `ListaDeConjuntos.jsx`, `Atividade.jsx`, `SaldoGeral.jsx` (a mensagem do Início e o painel da Atividade), `Perfil.jsx`, `Busca.jsx`, `Notificacoes.jsx`, `AcertoRapido.jsx` |
| Criar e entrar | `FolhaDeCriar.jsx` ("O que vamos criar?"), `NovoConjunto.jsx` (tipo, Conjunto e Pessoas), `PrimeirosPassos.jsx` (Itens, em `EscolherItens.jsx`, Despesas e Período), `FolhaDeEntrar.jsx`, `LancarEm.jsx` (escolher o conjunto do "+") |
| Painel do conjunto | `Hub.jsx` (o painel), `PastaDoPainel.jsx` (as abas Saldos, Despesas, Acertos e Relatórios), `Pessoas.jsx`, `Configurar.jsx`, `FolhaDeCompartilhar.jsx`, `Historico.jsx`, `AgendaDoConjunto.jsx` |
| Lançar | `FolhasDeLancar.jsx` (o que cada modal mostra), `EntradaDeDespesa.jsx` e `RevisaoDaEntrada.jsx` (protótipo de Escanear, Importar e Banco), `LancarDespesa.jsx` (avulsa e recorrente), `LancarLembrete.jsx`, `LancarRegistro.jsx`, `EditarLancamento.jsx` (também edita um item) |
| O que foi lançado | `Ver.jsx` (a busca e os meses; dentro dela, `VerDespesas.jsx`, `VerLembretes.jsx` ou `VerRegistros.jsx`), `Lancamento.jsx` (um lançamento sozinho, ou os dados de um item), `DespesaCiclica.jsx` |
| Itens e categorias | `Itens.jsx`, `AdicionarItem.jsx` (a ficha, para adicionar e editar), `CategoriasDoConjunto.jsx` |
| Acertos e relatórios | `Acertos.jsx` (a aba Acertos), `Relatorios.jsx` (a lista), `VerRelatorios.jsx` (a busca, com Período e Análise), `Saldos.jsx`, `Periodo.jsx` (o modal Configurar período), `DetalheDoPeriodo.jsx`, `FecharContas.jsx`, `AvisoDeAcertar.jsx` (o aviso antes de acertar) |
| Apoio das telas | `comum.js`, `graficos.jsx`, `linhasDeDespesa.jsx` |

## `src/passos/`: o Acertar conjunto

`telas/FecharContas.jsx` conduz os passos; aqui ficam eles e suas peças:

| Grupo | Arquivos |
| --- | --- |
| Etapas | `Revisao.jsx` (Pessoas, Itens, Despesas e Agenda), `PassoAgenda.jsx`, `PassoRateio.jsx` (Fechar), `secoes.js` (a ordem das seções) |
| Fechar | `QuemCede.jsx`, `Acerto.jsx` (as transferências), `RelatorioImpresso.jsx` (o PDF) |
| Agenda e período | `DiaDaAgenda.jsx` (o dia escolhido, na página ou em modal), `LinhaDoTempo.jsx` |
| Uso comum | `UsoComum.jsx`, `EscolhaDePreset.jsx`, `Regua.jsx` |
| Item | `CartaoItem.jsx`, `QuemPagou.jsx`, `ajudas.jsx` |

## `src/estilos/`: o CSS, em módulos

`index.css` importa tudo **na ordem da cascata**: primeiro `base/`, depois
`telas/`. A numeração de cada arquivo é a ordem; um módulo de baixo pode
sobrepor um de cima, então não troque a ordem sem conferir.

| `base/` | |
| --- | --- |
| `01-tokens.css` | cores, fontes, cantos (`--canto-campo` é o de todo campo), reset |
| `02-esqueleto-e-navegacao.css` | esqueleto da página, cabeçalho, etapas |
| `03-campos-e-botoes.css` | fichas, `.caixa`, `.botao` |
| `04-segmentado-pastilhas-alertas.css` | toggles, pastilhas, alertas |
| `05-passos-do-fechamento.css` | as etapas do Acertar conjunto |
| `06-ajuda-e-apoio.css` | mensagens, ajuda, barreira de erro, apoio |
| `07-agenda.css` | ciclos de leitura, agenda, dia do uso |
| `08-relatorio-impresso.css` | o relatório impresso (`body.imprimindo-relatorio`) |
| `09-agenda-e-historico.css` | agenda do mês, histórico |
| `10-acerto.css` | acerto e quem cede |
| `11-linha-do-tempo.css` | linha do tempo, símbolos de ciclo, seletor de pessoas |
| `12-contas.css` | contas (faturas) e o fichário |

| `telas/` | |
| --- | --- |
| `01-moldura-e-tipografia.css` … `06-folha-de-criar.css` | a moldura, o Início, Conjuntos, a barra de baixo e "O que vamos criar?" |
| `07-novo-conjunto.css` | criar um conjunto e o tubo das pessoas |
| `08-hub.css`, `22-painel-e-post-it.css` | o painel do conjunto |
| `09-graficos.css` … `16-atividade-e-perfil.css` | gráficos, despesas, saldos, agenda, lembretes, registros, recorrente, notificações, atividade e perfil |
| `17-avisos-e-ajustes.css` | aviso flutuante e ajustes de várias telas |
| `18-abas-de-pasta.css`, `19-lancar-e-busca.css`, `20-lancamento-e-edicao.css` | abas de pasta, lançar, busca, um lançamento e a edição |
| `21-campos-de-escolha.css` | teclado de divisão, quem pagou/divide |
| `23-modal-de-lancamento.css`, `24-financeiro.css`, `25-fluxos.css` | o modal de lançar, a pasta do painel e os acertos, Lançar em, Primeiros Passos e apresentações |
| `26-atalho-ia.css`, `27-boas-vindas.css` | a .IA e as boas-vindas |
| `28-categorias.css` | a tela Categorias |
| `29-entrada-de-despesa.css` | Escanear, Importar e Banco |

Estilo novo: ponha no módulo da tela; para uma área nova, crie
`telas/NN-nome.css` e importe-o em `index.css` no lugar certo da ordem.

## Testes

- Ficam ao lado do código, com o nome `*.teste.js|jsx|ts` (`vitest.config.js`).
- `src/App.teste.jsx` percorre o app inteiro pelas telas; os de `nucleo/`
  testam as regras; `estilos/semSerifa.teste.js` varre todos os módulos de CSS.
- `npm test` roda os testes; `npm run checar`, os tipos; `npm run verificar`, os dois.
  `npm run build` confere os tipos e gera a build.

## Guardado no navegador (`localStorage`)

Tudo com o prefixo `ceder:` (e `cdr:` dos dados antigos); **Perfil → Apagar
tudo** limpa os dois. Chaves de interface: `ceder:boasVindas`,
`ceder:apresentacoes`, `ceder:atalhoIA`, `ceder:posicaoDaIA`. Os conjuntos são
de `nucleo/persistencia.js`; o perfil, de `nucleo/perfil.js`.
