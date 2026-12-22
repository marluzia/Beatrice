# Como rodar um teste, do primeiro contato ao relatório entregue

Este é o manual da operação, não do código. Quem vai pegar uma linha do painel
administrativo e levar até o relatório lê este arquivo. Para entender o motor
por dentro, o arquivo é o `README.md`.

Até aqui, as 22 linhas do painel têm o mesmo responsável. O objetivo deste
documento é que isso deixe de ser verdade.

---

## A regra que não se negocia

**Não peça a fatura inteira.** Não precisamos de endereço, número do cliente,
número da instalação, CPF nem código de barras. Nada disso entra em nenhum
cálculo, e pedir cria um risco que não temos por que correr.

O que precisamos da fatura são três coisas:

1. as linhas da tabela de valores   nome, quantidade e valor, do jeito que
   estão escritas;
2. as duas datas de leitura;
3. nada mais.

Se a pessoa mandar a fatura inteira por conta própria, **recorte a parte que
interessa, apague o resto e avise que apagou.** Isso aparece na conversa como
cuidado, não como burocracia   e é uma das poucas coisas que nos separa de uma
planilha qualquer.

Os dados ficam no navegador de quem atendeu. Não há servidor, não há conta, não
há login. Se você limpar os dados do site, os conjuntos somem   por isso existe o
botão **Baixar** em **Configurar conjunto** (nos três pontos do painel do
conjunto). Para qualquer conjunto que você não possa perder, baixe o arquivo e
guarde.

### Mandar o conjunto para o cliente

**Baixar** gera um `.ceder.json` com o fechamento inteiro: moradores, faturas,
agenda, itens, quem pagou e quem cedeu. O cliente abre o link da CEDER no
navegador dele, vai em **Perfil → Trazer de um arquivo**, escolhe o `.ceder.json`, e o
conjunto abre já carregado   ele pode mexer na régua, trocar quem cede e refazer
a conta por conta própria.

Mande os dois: o **relatório** (PDF ou JPG), que é o que ele lê, e o **JSON**,
que é o que ele abre. Um é a conclusão, o outro é a conta aberta.

Atalho: nos três pontos do painel do conjunto, **Compartilhar** gera um
**link** ou o **QR Code** desse link. Quem abre recebe a mesma cópia que o
`.ceder.json` levaria, sem precisar baixar arquivo. É um retrato do momento:
o que mudar depois, de um lado ou do outro, não se sincroniza. Conjunto muito
grande pode não caber num QR Code; aí mande o link.

Três coisas para saber antes de mandar:

- O arquivo sai com o nome do conjunto, acentos e tudo: `República da Serra  
  junho.ceder.json`. Dê um nome que o cliente reconheça antes de baixar.
- Importar **não apaga** o que o cliente já tiver. Se ele importar o mesmo
  arquivo duas vezes, a cópia vira `Nome (2)`, e não duas linhas iguais.
- Arquivo de uma versão anterior da CEDER sobe sozinho ao ser importado. Arquivo
  de uma versão mais nova que a do site é recusado com aviso   se isso
  acontecer, o site do cliente está desatualizado.

---

## Os estados do painel

| estado | o que significa | o que fazer |
| --- | --- | --- |
| Contato inicial | mandamos a primeira mensagem, sem resposta ainda | esperar; cobrar uma vez depois de 4 dias |
| Aguardando dados | topou, recebeu a planilha, não devolveu | cobrar uma vez por semana, no máximo duas vezes |
| Relatório entregue | mandamos o fechamento | pedir o feedback, que é o que vale o teste |

Só existe uma coisa pior que não responder: cobrar três vezes. Depois da
segunda, deixe a linha parada e vá para a próxima.

---

## Passo 1   primeiro contato

A mensagem de abordagem está em `8. MARKETING, IDEIAS, FEEDBACKS /
COMUNICAÇÃO-CLIENTE.docx` no Drive. Não improvise a primeira: ela já foi
testada 22 vezes.

Registre a linha no painel **na hora**, com origem (Orgânico, Redes Sociais,
WhatsApp, Indicação) e tipo (República, Coliving, Casa, Apartamento,
Flatsharing, Cohousing, Multipropriedade). A origem é o que vai dizer, daqui a
dois meses, onde vale gastar tempo de prospecção.

---

## Passo 2   coleta

Mande a planilha `ceder-teste-moradia.xlsx` e a lista de dados. A planilha tem
cinco abas e a instrução está na primeira.

A aba que as pessoas pulam e que **não pode ser pulada é a 4: como vocês
dividiram no último mês.** Sem ela não existe comparação, e sem comparação o
relatório é um número solto que não convence ninguém. Se a pessoa devolver sem
a aba 4, peça de novo antes de calcular.

Quando o dado vier pelo chat em vez da planilha, tudo bem   transcreva você
mesma para a planilha antes de lançar. Não lance direto da conversa: é onde se
perde linha de fatura.

---

## Passo 3   fechamento no app

Abra a CEDER, toque no **+** da barra de baixo → **Novo conjunto** (ou
**Conjuntos → Novo conjunto**), e escolha o tipo:

| tipo | quando usar |
| --- | --- |
| Evento | compra, festa, vaquinha, transporte   sem fatura, sem ciclo, sem dias |
| Temporada | viagem, acampamento, espaço alugado   marca a estadia na agenda e divide por dias, sem fatura |
| Familiar | casal ou família, até 5 pessoas   uso comum por igual de partida |
| Moradia | república, coliving, alojamento, flat dividido   uso comum Moderado, Comunal, Temporal ou Livre; marca sempre os dias fora |
| Multi | casa de praia, chalé, lancha, imóvel de temporada   a calculadora completa; na agenda, escolhe marcar a estadia ou os dias fora |

Na tela seguinte vão só o **nome**, a **moeda** e as **pessoas**: você entra
primeiro, e os outros entram como **Convidado** (pelo nome, sem conta no app).
Link, QR code e Contato ainda não funcionam para convidar. **A moeda não muda
depois**: um conjunto em euro fica em euro. Se o grupo tiver gastos em duas
moedas, são dois conjuntos. A data do conjunto é a de criação; o período da
temporada se escolhe na última etapa da criação e se ajusta depois, no lápis ao
lado do mês.

O painel do conjunto tem quatro teclas: **Acertar**, **Lançar**, **Catalogar** e
**Consultar**. O menu de cima leva a **Financeiro**, **Agenda** e **Pessoas**. Para
voltar ao resto do app, a seta do topo.

Para lançar: **Lançar** → Despesa, Lembrete ou Registro. A despesa já vem como
avulsa; para uma conta que chega todo mês, troque para **Cíclica**. Escolha a
categoria e preencha quem pagou, o valor, como divide, quem paga e quando foi. O
que foi lançado se confere em **Consultar**.

Tocar num lançamento mostra só ele, com **quem lançou** e **quando**. Nos três
pontos, **Editar** só aparece para quem lançou e para o admin; os outros podem
**duplicar**, e a cópia passa a ser deles. Se o cliente disser que "não consegue
editar", é isso: peça a quem lançou, ao admin, ou duplique. O que já foi acertado
num período fechado ninguém edita.

**Editar** abre o mesmo formulário de lançar, já preenchido. Só muda depois de
**Salvar edição**, e cada edição fica no **Histórico** (nos três pontos do
painel), com quem editou, quando e o antes e o depois de cada campo. É por ali
que se responde "quem mudou esse valor?".

**O tipo não muda depois de criado.** Evento não vira Temporada, nem o
contrário; escolha certo na criação. Só a Moradia troca depois o
jeito de dividir o uso comum, em Configurar conjunto. Evento e Temporada
começam sem nenhuma despesa.

Os aparelhos que gastam kWh ou m³ (geladeira, máquina de lavar, ar, chuveiro)
se cadastram em **Catalogar → Itens**. São eles que recebem os
registros de uso. Na Multi, ali também entram **embarcações e equipamentos**
(lancha, jet ski, gerador): escreva quanto custa a hora (ou o uso) e registre
quem usou; só conta o que cai dentro do período.

**O período** se ajusta no lápis ao lado do mês, no painel e no Financeiro. Tem de
25 a 40 dias (a temporada, de 2 a 90), e o início não vai mais de 40 dias para
trás. Se houver despesa em aberto com data de antes do período (ou fatura que
terminou antes), ela aparece na etapa **Despesas** do acerto com a escolha
**Entra na conta / Fica de fora**. Pergunte ao cliente: aquilo já foi acertado no
mês anterior? Se sim, fica de fora.

O modo não muda o cálculo. Muda com o que o conjunto abre, e **como a tela pergunta
a presença**: na moradia marcam-se os dias **fora**; na Multi, os
dias de **estadia** (ou os dias fora, se o conjunto escolher em Configurar ou
na agenda). Quem marca estadia e não tem dia marcado conta zero, e isso é
proposital.

Dê um nome ao conjunto que você reconheça daqui a um mês: `República da Serra  
setembro`, não `teste 3`.

### Lançar e acertar, na ordem

O programa sempre abre no **Início**. Abra o conjunto pela lista em
**Conjuntos**. Primeiro se lança tudo; depois, **Acertar → Conjunto** passa por
cinco etapas: **Pessoas, Itens, Despesas e Agenda**, que são conferência, e
**Fechar**, com as seções **Quem cede, Divisão, Transferências e Exportar**. O
evento e a temporada não têm Itens, e o evento também não tem Agenda.

**As contas do mês.** Em **Lançar → Despesa → Cíclica**, escolha a conta (água,
luz ou outra que o grupo já tenha) ou **+ Outra conta** para gás encanado,
aluguel, condomínio, internet: dê o nome e diga o que ela mede. **Só valor** pede
o valor e como divide; **kWh** ou **m³** abrem como a fatura de luz ou de água,
com linhas. Até 8 contas.

Lance as linhas da fatura como elas estão escritas. Para cada linha, escolha o
comportamento:

- **consumo**   acompanha o que foi medido (energia elétrica, tarifa de água).
  Tem quantidade em kWh ou m³.
- **taxa fixa**   não depende de consumo (iluminação pública, custo mínimo).
  Divide igual entre todo mundo.

Essa classificação é sua, não da pessoa. Ela copia; você interpreta.

As duas datas de leitura resolvem o ciclo. Se não vierem, **deixe as duas em
branco**   aí vale o mês de referência inteiro. Meia data gera contagem de dias
que não vem de lugar nenhum.

**Período de corte.** Em Configurar período, a figura mostra os ciclos de cada
conta. **Sem corte**, o período vai do ciclo que começa primeiro ao que termina
por último. **Com corte**, o grupo diz o período inteiro: digite início e fim, ou
arraste as duas bolinhas da barra. Uma conta que termina depois do corte aparece
com aviso, porque é do período seguinte.

**Pessoas.** Quem está no conjunto se acerta em **Pessoas**, no menu de cima.

**Marque os dias na agenda, um a um.** Com as datas, a divisão por presença passa
a ser exata: o app sabe se duas viagens coincidiram. Sem elas ele precisa supor
que não coincidiram, e avisa em amarelo que supôs. A diferença é dinheiro de
verdade: num ar-condicionado de R$ 300 com duas pessoas fora cinco dias, quem
ficou paga R$ 133,33 se as ausências coincidiram e R$ 116,67 se não.

**Itens.** O que a casa tem que gasta luz ou água, e quem usa. Só o que for
relevante: um chuveiro que todo mundo usa igual não muda a divisão; o
ar-condicionado de um quarto muda muito. O item **cíclico** consome um recurso
que já vem numa fatura (tem teto, porque sai de dentro da conta); o **avulso**
tem preço próprio e soma por cima.

**Quando foi**, numa despesa, não muda a divisão   serve para ela aparecer na
agenda e no histórico. Um período entra na agenda uma vez só, no dia em que
começa.

Para cada item, escolha a regra de divisão. A regra é da casa, não nossa   a
aba 4 da planilha diz como eles dividem hoje, e esse é o ponto de partida.

**A régua do uso comum** muda-se em Configurar conjunto ou nos três pontos do
painel, não no acerto. Ajuste antes de acertar.

**Fechar.** Primeiro **Quem cede**, depois a **Divisão** (quanto é de cada um e
por quê), depois **Transferências** e, por último, **Exportar**.

**O acerto passa a valer em Transferências.** Antes de entrar ali o app avisa
para conferir tudo: o período fecha, o próximo começa, e as despesas pagas, os
registros e os lembretes dele não se alteram mais. O período precisa ter ao menos
25 dias para ser acertado antes da data final. Passada a data, ele fecha sozinho,
e cada pessoa recebe a pergunta "Você vai ceder?": o primeiro sim cede; se todos
disserem não, cede o último a responder.

### Quem pagou (e quando deixar em branco)

Despesa **sem pagador fica pendente**: não entra nas transferências e segue
pendente no período seguinte, até alguém marcar quem pagou. **Com pagador**,
alguém adiantou pelo grupo, e os outros devem a essa pessoa.

Pergunte ao cliente quem pagou cada conta. Pendentes se marcam como pagas em
**Acertar → Despesas**.

O que sai de dentro da fatura   geladeira, máquina, chuveiro   **não tem
pagador próprio**. Quem pagou aquilo foi quem pagou a conta de luz.

### Quem cede o centavo

Quando a divisão não fecha em dinheiro, alguém fica com a diferença. A seção
**vem antes** da Divisão, porque a escolha muda aqueles valores.

Toque na caixa de quem cede. Cada pessoa tem uma caixa com o nome e o R; só
a caixa de quem cede troca para o R. (com o ponto, que é a moeda), e o valor
muda na hora na seção de baixo.

**O app não escolhe por ninguém.** Se a casa não decidir, a moeda fica sem dono,
a soma do que cada um deve não bate com o devido (e a tela diz isso), e as
**Transferências ficam travadas**. Não é bug: é a conta estar em aberto.

Então pergunte à casa quem cede, sempre. Vale puxar o assunto: é o momento em
que a casa percebe o que a CEDER está fazendo.

**Se você mexer na régua do uso comum depois, a escolha se desfaz** e precisa
ser feita de novo. Não é bug: a régua muda o resíduo, e a escolha anterior foi
tomada sobre outra conta.

Quando a divisão fecha redonda, a seção diz *"Fizemos o sistema ceder ;)"* e
não há o que escolher.

---

## Passo 4   ler os alertas antes de enviar

O motor avisa quando alguma coisa não fecha. **Nenhum relatório sai com alerta
vermelho.**

| alerta | o que fazer |
| --- | --- |
| Os itens de consumo passam o valor da fatura | os kWh ou m³ lançados estão altos demais; confira as quantidades |
| Há valor a dividir e nenhum morador cadastrado | faltou cadastrar quem mora |
| Um item está sem ninguém marcado | ou marque alguém, ou apague o item |

E dois avisos amarelos que **devem ir no relatório, não ser escondidos**:

- **Os centavos.** Cem reais entre três pessoas dá 33,33 cada, e três vezes
  33,33 são 99,99. O recado agora aparece dentro de **Quem cede**, junto da
  decisão que ele pede, e não mais na pilha do topo. Esse texto é a marca do
  produto; não apague.
- **A estimativa de presença.** Só aparece quando os dias **não** foram
  marcados na agenda. Se aparecer, volte à Agenda e marque os dias de
  cada um: o aviso some e a conta fica exata. Não mande relatório com esse
  aviso quando você tem as datas   é trabalho de um minuto.

---

## Passo 5   entregar e pedir o feedback

Exporte pela seção **Exportar** do acerto (PDF ou JPG) ou, depois, por
**Consultar → Relatórios**, e mande. O cabeçalho do
relatório traz o R. e **diz que tipo de conjunto é**   moradia,
multipropriedade, casa ou família, evento   e se a presença foi marcada por
ausência ou por estadia. Quem recebe lê os mesmos números de jeitos diferentes
conforme isso, então confira se o modo está certo antes de enviar.

O relatório agora registra o dinheiro inteiro: além de quanto cada um deve,
ele traz **Quem pagou** (cada despesa com quem desembolsou) e **O acerto**
(quanto cada um adiantou e as transferências). Vale para o PDF e para o JPG.
Se faltar decidir quem cede, o relatório sai dizendo **em aberto** em vez de
imprimir transferências que não fecham   nesse caso, volte e feche o Quem cede
antes de enviar.

No envio, diga quatro coisas, nesta ordem:

1. quanto cada pessoa paga;
2. **a diferença em relação a como eles dividiam antes**   é isto que convence;
3. **o acerto**: quem transfere para quem, e quanto. O *Compartilhar* do
   Exportar já monta o texto pronto para o grupo;
4. o que foi suposto e o que ficou de fora.

Depois marque **Relatório entregue** no painel e pergunte duas coisas: se o
número fez sentido e se podemos publicar sem nome. A autorização de publicar é
o que alimenta o Instagram, e a resposta sobre o número é o que corrige o
motor.

---

## Para o mês seguinte

Não há o que copiar: ao acertar (ou passada a data final), o período fecha e o
seguinte começa no mesmo conjunto, com as mesmas pessoas e os mesmos itens. Os
períodos fechados ficam em **Consultar → Relatórios**. Não crie conjunto novo.

---

## Armadilhas conhecidas

**Máquina de lavar fora do ciclo.** Uma lavagem de dia 2 pode cair dentro do
ciclo da luz e fora do ciclo da água, se os dois ciclos não coincidirem. O
motor detecta e avisa que aquela parte vem na próxima fatura. Não é erro:
repita o mesmo dia no fechamento do mês seguinte.

**Multi e custo fixo.** Condomínio, seguro, IPTU e marina não dependem de
uso. Use o item **Espaço** e divida por **cotas** (quem tem 2 cotas paga o
dobro de quem tem 1) ou por **%**. **Avise o cliente de que as cotas são
lançadas item a item**, não guardadas no conjunto, então se repetem em cada
custo fixo.

**Quase igual.** Quando todo mundo divide igual mas alguém paga um pouco a mais
ou a menos (pediu um prato mais caro, levou a bebida dele), use **ajuste**: a
conta fica igual e cada caixa soma ou tira daquela pessoa.

**Chuveiro.** É quase sempre a maior carga da casa e o dado mais difícil de
coletar. Peça faixa de hábito (banho curto, médio, longo), nunca cronômetro, e
entregue como estimativa com margem, nunca como medição.

**Potência de aparelho.** Quando a pessoa mandar marca e modelo em vez do kWh,
procure a etiqueta ou o manual. Em caso de dúvida, use faixa e diga no
relatório que é faixa.

---

## Quando algo está errado no cálculo

Não conserte na mão nem ajuste o número no relatório. Abra uma **issue** no
repositório com: o modo do conjunto, o que você lançou, o que o motor devolveu e o
que você esperava. Se der, use o botão **Baixar** e anexe o arquivo do conjunto  
com ele, qualquer pessoa reproduz o caso exato.

Relatório entregue com número ajustado na mão é o único jeito garantido de
perder a confiança que o motor leva meses construindo.
