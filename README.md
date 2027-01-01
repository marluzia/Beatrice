# CEDER: Calculadora de Despesas

**Versão 3.0 · Calculadora Beatrice Buffada**

Modéstia à parte, é a calculadora mais justa da internet para controlar despesas
e pagamentos em moradias compartilhadas. Ela vem sendo desenvolvida desde 2023, a
partir de várias experiências reais em alojamentos e repúblicas. A CEDER divide as
contas da casa por dias em casa e por uso de aparelhos e serviços, e diz o que
cada pessoa deve pagar.

| Guia | Para quê |
| --- | --- |
| `README.md` | o que o app faz e as decisões por trás |
| [`ESTRUTURA.md`](ESTRUTURA.md) | onde fica cada coisa no código |
| [`EQUIPE.md`](EQUIPE.md) | rodar um teste de cliente, da primeira mensagem ao relatório |

## Como rodar

Precisa do Node 26.15.1 ou mais novo (`.nvmrc`).

```
npm install
npm run dev:vite    # servidor de desenvolvimento
npm run verificar   # tipos e testes
npm run build       # tipos e a build, em dist/
npm run preview     # serve a build
```

`npm run dev` refaz a build a cada mudança.

## A ideia

Todo item é a mesma coisa: um custo, um grupo de participantes e uma regra de
peso. Despesa fixa, variável e individual não são três mecanismos: são combinações
de quem paga e como divide. O custo tem três origens:

| origem | de onde sai | tem teto? |
| --- | --- | --- |
| `consumo` | da fatura de um ciclo medido (luz, água, gás) | sim |
| `porUso` | da fatura, conforme quantos usos houve | sim |
| `reais` | do bolso: soma por cima das faturas | não |

O que sobra das faturas depois dos itens vira **uso comum**, dividido pela régua
(por dias ↔ por igual). Daí o invariante: a soma cobrada é a soma das faturas dos
ciclos ligados mais os itens em reais.

## Conjuntos

A CEDER divide despesas de **conjuntos**, e dá para ter quantos quiser no mesmo
navegador. O **tipo** se escolhe ao criar e não muda depois. Um tipo é um conjunto
de padrões, nunca um cálculo diferente: todos usam o mesmo motor
(`nucleo/modos.js`). Se um tipo algum dia precisar de uma conta própria, o modelo
quebrou.

| chave | na tela | agenda | despesa recorrente | uso comum | presença |
| --- | --- | --- | --- | --- | --- |
| `evento` | Evento | não | não | não tem | não conta dias |
| `temporada` | Temporada | sim, no período | não | não tem | marca os dias **fora**; despesas nascem por dias |
| `familia` | Familiar | sim | sim | régua, começa por igual | marca os dias **fora** |
| `moradia` | Moradia | sim | sim | um dos quatro presets | marca os dias **fora** |
| `multipro` | Multi | sim | sim | régua livre | **cada pessoa escolhe**: estadia (padrão) ou dias fora |

Evento e Temporada nascem sem despesa nenhuma e têm um fechamento só: acertar é
encerrar. Encerrado, o conjunto só se vê, até alguém que administra reativar.

### Os presets da Moradia

O preset fixa a `calibragem` do uso comum e decide se a régua aparece. Troca-se em
Configurar conjunto › Preferências.

| preset | uso comum | régua |
| --- | --- | --- |
| `moderada` (padrão) | 50% por igual, 50% por dias | escondida |
| `comunal` | 100% por igual | escondida |
| `temporal` | 100% por dias | escondida |
| `livre` | o que a casa arrastar | visível |

Conjunto salvo antes dos presets abre como Livre, com a régua que tinha.

### A presença

Onde o normal é estar, marca-se a exceção: os dias fora (`ausencias`). Onde o
normal é não estar, marcam-se os dias de estadia (`presencas`). Quem decide é o
tipo ou, na Multi, cada pessoa (`morador.marcacao`), nunca o campo que estiver
preenchido: numa lista de estadias vazia, a pessoa ainda não foi; numa de
ausências vazia, ficou o tempo todo.

Trocar a marcação não converte nada: cada lista guarda os dias marcados nela
(`nucleo/marcacao.js`). A inversão acontece só em `traducao/morador.js`; o domínio
recebe sempre `diasFora`.

### A moeda

Escolhe-se ao criar e não muda (`estado.moeda`, `nucleo/moedas.js`). São quinze,
todas arredondadas em duas casas. O cálculo não muda com a moeda; muda o símbolo.
Só se soma dinheiro da mesma moeda: por isso o saldo do Início tem um seletor.

## O cálculo

### As nove divisões

Todo item oferece todas, em qualquer tipo de conjunto. Onde não se contam dias (o
evento), dias e presença não aparecem.

| regra | na tela | o que pesa | observação |
| --- | --- | --- | --- |
| `igual` | igual | 1 por cabeça | |
| `porcentagem` | % | a fatia declarada | avisa se não somar 100 |
| `valor` | valor | o valor declarado | avisa se não fechar com o custo |
| `cotas` | cotas | cotas por pessoa (em branco = 1) | 2 cotas pagam o dobro de 1 |
| `ajuste` | ajuste | igual, mais ou menos o ajuste de cada um | quem tem +R$ 10 paga 10 a mais, e o resto se divide igual |
| `dias` | dias | dias em casa | |
| `horas` | horas | horas que usou | decimal |
| `presenca` | presença | cada dia, entre quem estava em casa | sem as datas marcadas, estima e avisa |
| `uso` | uso | vezes que usou | inteiro |

### Ciclos

As contas que chegam de tempos em tempos são **ciclos** (`estado.ciclos`, até 8).
Luz e água vêm de fábrica (`"luz"` e `"agua"`), desligadas; o grupo liga as que tem
e cria outras. O **recurso** diz o que a conta mede:

| recurso | linhas de consumo | o que sobra |
| --- | --- | --- |
| `kwh`, `m3` | dão a tarifa; os aparelhos tiram dali, com teto | vira uso comum |
| `null` (aluguel, internet) | sem tarifa nem quantidade | a conta inteira |

Uma conta se divide de um de dois jeitos: **Calculadora**, a fatura inteira por uma
regra, ou **Registros + régua**, pelo consumo de cada item, com a sobra pela régua.
Só no segundo os itens tiram consumo dela.

No período seguinte a conta vem como estava: quem paga, quem divide, como, o dia do
vencimento e o começo da leitura (`faturaComoAnterior`). Só o valor e o fim da leitura
ficam por preencher.

O domínio recebe só os ciclos ligados e não distingue os de fábrica dos outros:
`__<id>` é o uso comum de cada um, e `__taxa_<id>_<n>`, as taxas.

### Itens

Um item **faturado** consome um recurso que já vem numa fatura (a geladeira, o
chuveiro). O consumo fica numa tabela por ciclo, uma por jeito de medir:
`consumoPorCiclo` (total do mês), `porHoraPorCiclo` e `porUsoPorCiclo`. Um chuveiro
elétrico puxa luz e água ao mesmo tempo. Alguns modelos têm a conta fixa (a
geladeira é luz); nos outros, a pessoa escolhe (`livres`).

Um item **tabelado**, só na Multi, tem preço próprio e soma por cima: a lancha por
hora, o gerador por uso.

**Registros** são os usos com data. Valem para o que se mede por uso ou por hora, e
cada um conta no ciclo em que caiu. A conta não precisa estar ativada, mas o item
precisa estar completo (`faltaParaRegistrar`, em `nucleo/lancarEm.js`).

### O período

É a janela analisada: `{ de, ate }`, com `ate` exclusivo.

- **Sem corte**, vai do ciclo ligado que começa primeiro ao que termina por último
  (`janelaDoFechamento`).
- **Com corte** (`estado.corte`), é o que o grupo escolheu, até 30 dias antes do
  primeiro ciclo e 30 depois do último. Uma conta que termina fora dele entra, com
  aviso.

Tem de 25 a 40 dias e começa no máximo 40 dias antes de hoje; o da temporada, de 2
a 90. Depois do primeiro fechamento, o início é o fim do anterior, e só o fim se
escolhe. Muda-se no lápis ao lado do mês, no painel.

**Antes do período**: uma despesa em aberto de antes do início ganha, no acerto, a
escolha "Entra na conta" ou "Fica de fora" (`naConta`). Sem escolha, tudo entra.

## O acerto

Só entra no acerto o que alguém pagou. A despesa **pendente**, sem pagador, continua
pendente no período seguinte.

O **centavo** que a divisão não fecha não tem dono até a casa escolher quem cede
(`nucleo/cessao.js`). Enquanto isso, as transferências ficam travadas. Mexer na
régua desfaz a escolha.

**Acertar conjunto** passa por Pessoas, Itens, Despesas e Agenda, que são
conferência, e por **Fechar**: Quem cede, Divisão, Transferências e Exportar. O
evento e a temporada não têm Itens, e o evento também não tem Agenda. O acerto vale
a partir das Transferências: o período fecha hoje e o próximo começa amanhã
(`acertarHoje`). Precisa de ao menos 25 dias de período.

Passada a data final, o período **fecha sozinho** (`rolarPeriodos`). Se falta alguém
ceder, cada pessoa recebe "Você vai ceder?" (`nucleo/votacao.js`): o primeiro sim
cede; se todos dizem não, cede quem ficou por último.

Fechado o período:

- as despesas pagas, os registros e os lembretes ganham `fechadoEm`, e ninguém os
  altera mais;
- as transferências não confirmadas entram na conta do período seguinte;
- a divisão fica guardada num retrato (`nucleo/retrato.js`), e o relatório continua
  disponível.

## As telas

O design segue o Figma "App CEDER", numa fonte só, sem serifa (Instrument Sans).

**Fora dos conjuntos**, a barra de baixo tem Início, Conjuntos, Atividade (o saldo
por moeda; o resto ainda em espera) e Perfil, com o **+** no meio.

- **Início**: a mensagem do saldo (verde, vermelha ou branca), Acertar, Escanear e Hoje (atrasos, vencimentos e o
  que foi lançado). A lupa abre a busca geral: um termo procura em
  tudo, e o voltar de um achado retorna a ela. Em Conjuntos, a busca filtra a própria lista.
- **+**: conjunto, despesa, registro ou lembrete. Fora de um conjunto, primeiro se
  escolhe em qual lançar.

**Dentro de um conjunto**, o menu de cima tem Painel, Agenda e Pessoas. A seta do
topo sai para Conjuntos; o voltar das seções da barra cai na última tela em que se
estava.

- **Painel**: o mês do período, o filtro Saldos | Despesas | Acertos | Relatórios e o
  quadro de lembretes. Listas resumidas mostram três coisas (`nucleo/limites.js`): "Ver mais"
  abre ali mesmo, "Ver todas" leva à tela da lista.
- **Agenda**: tocar num dia o circula e mostra, debaixo do mês, quem esteve ou faltou e o
  que foi lançado nele; Novo lançamento entra no lugar da barra de baixo.
- **Três pontos**: Compartilhar, Configurar conjunto e Histórico.
- **Configurar conjunto**: Geral (nome, descrição, você, ações) e Preferências
  (Agenda, Categorias, Itens e Uso comum, cada um só onde existe).

**O status de uma despesa** (`statusDaDespesa`): paga, se alguém pagou; senão,
atrasada (passou do vencimento), a vencer (faltam até 3 dias) ou pendente.

**Quem edita**: quem lançou e os admins (`podeEditar`, em `nucleo/autoria.js`); os
outros duplicam, e a cópia é deles. Salvar uma edição guarda quem editou, quando e o
antes e o depois de cada campo (`estado.edicoes`), e aparece no Histórico.

**Relatório** é o que se exporta de um conjunto; **recibo**, de uma despesa. Os dois
saem em PDF, em JPG ou por Compartilhar.

**Compartilhar conjunto** gera um link, ou o QR Code dele, com uma **cópia** do
conjunto dentro do próprio endereço (`#conjunto=…`), sem servidor. É um retrato do
momento: não há sincronização, e o "quem é você" não vai junto.

**Ainda não funcionam** (avisam "em breve"): o chat com IA, convidar por link ou QR code e
adicionar amigos. **Escanear, Importar e Banco são um protótipo**: usam dados inventados
(`nucleo/exemplosDeEntrada.js`) e não gravam nada. Uma nota vira uma despesa com os itens
dentro; do banco, cada compra marcada é uma despesa. Um Contato
entra pelo @, mas, sem contas no app, fica só como um nome.

## O que fica guardado

Tudo vive no `localStorage` deste navegador (`nucleo/persistencia.js`). Limpar os
dados do site apaga os conjuntos; **Baixar**, em Configurar conjunto, guarda um
`.ceder.json`.

Estes campos do estado não mudam a divisão:

| campo | o que é |
| --- | --- |
| `voce` | a pessoa que é você neste conjunto (sem ele, vale o nome do Perfil) |
| `admins` | quem administra |
| `descricao`, `desde`, `moeda` | a descrição, o dia da criação e o código da moeda |
| `lembretes` | listas e notas, com data opcional |
| `pagamentos` | as transferências confirmadas, pela chave `de>para:centavos` |
| `historicoDeCiclos` | quanto cada ciclo custou nos fechamentos anteriores |
| `lancadoPor`, `lancadoEm` | em cada lançamento: quem lançou e quando |
| `edicoes` | o que foi editado: `ref`, `nome`, `mudancas`, quem e quando |
| `periodosFechados` | datas, total, transferências, retrato e, se for o caso, a votação de quem cede (`cessao`) |

### Versões antigas

Conjunto de versão antiga sobe sozinho ao abrir, sem mudar nenhum número:

- **v10**: as duas faturas fixas (`faturas: { luz, agua }`) viraram a lista de ciclos.
- **v12**: a Multi, que tinha a chave `temporada`, virou `multipro`; o evento longo
  (`eventoLongo`) virou a Temporada.
- **v13**: cada conjunto tem moeda; os de antes são em real.
- **v14**: a Temporada passou a marcar os dias fora, no lugar da estadia.
- **v15**: a fatura só está paga com a data em Pago.

Os testes escritos com duas faturas passam pela mesma migração (`nucleo/teste/`).
