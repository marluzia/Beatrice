# Como rodar um teste, do primeiro contato ao relatório entregue

Este é o manual da operação, não do código. Quem vai pegar uma linha do painel
administrativo e levar até o relatório lê este arquivo. Para entender o motor
por dentro, o arquivo é o `README.md`.

---

## A regra que não se negocia

**Não peça a fatura inteira.** Não precisamos de endereço, número do cliente,
número da instalação, CPF nem código de barras. Nada disso entra em nenhum
cálculo, e pedir cria um risco que não temos por que correr.

O que precisamos da fatura são três coisas:

1. as linhas da tabela de valores: nome, quantidade e valor, do jeito que
   estão escritas;
2. as duas datas de leitura;
3. nada mais.

Se a pessoa mandar a fatura inteira por conta própria, **recorte a parte que
interessa, apague o resto e avise que apagou.** Isso aparece na conversa como
cuidado, não como burocracia, e é uma das poucas coisas que nos separam de uma
planilha qualquer.

Os dados ficam no navegador de quem atendeu: não há servidor, conta nem login. Se
você limpar os dados do site, os conjuntos somem. Para qualquer conjunto que não
possa perder, use **Baixar**, em **Configurar conjunto** (nos três pontos do painel),
e guarde o arquivo.

### Mandar o conjunto para o cliente

**Baixar** gera um `.ceder.json` com o fechamento inteiro: moradores, faturas,
agenda, itens, quem pagou e quem cedeu. O cliente abre a CEDER no navegador dele, vai
em **Perfil → Trazer de um arquivo**, escolhe o arquivo, e o conjunto abre já
carregado. Dali ele pode mexer na régua, trocar quem cede e refazer a conta.

Mande os dois: o **relatório** (PDF ou JPG), que é o que ele lê, e o **JSON**,
que é o que ele abre. Um é a conclusão, o outro é a conta aberta.

Atalho: nos três pontos do painel, **Compartilhar** gera um **link** ou o **QR Code**
dele, com a mesma cópia. É um retrato do momento: o que mudar depois, de um lado ou
do outro, não se sincroniza. Conjunto muito grande pode não caber num QR Code; aí
mande o link.

Três coisas para saber antes de mandar:

- O arquivo sai com o nome do conjunto, acentos e tudo: `República da Serra
  junho.ceder.json`. Dê um nome que o cliente reconheça antes de baixar.
- Importar **não apaga** o que o cliente já tiver. Se ele importar o mesmo
  arquivo duas vezes, a cópia vira `Nome (2)`, e não duas linhas iguais.
- Arquivo de uma versão anterior da CEDER sobe sozinho ao ser importado. Arquivo
  de uma versão mais nova que a do site é recusado com aviso: o site do
  cliente está desatualizado.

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

## Passo 1: primeiro contato

A mensagem de abordagem está em `8. MARKETING, IDEIAS, FEEDBACKS /
COMUNICAÇÃO-CLIENTE.docx` no Drive. Não improvise a primeira: ela já foi
testada 22 vezes.

Registre a linha no painel **na hora**, com origem (Orgânico, Redes Sociais,
WhatsApp, Indicação) e tipo (República, Coliving, Casa, Apartamento,
Flatsharing, Cohousing, Multipropriedade). A origem é o que vai dizer, daqui a
dois meses, onde vale gastar tempo de prospecção.

---

## Passo 2: coleta

Mande a planilha `ceder-teste-moradia.xlsx` e a lista de dados. A planilha tem
cinco abas e a instrução está na primeira.

A aba que as pessoas pulam e que **não pode ser pulada é a 4: como vocês
dividiram no último mês.** Sem ela não existe comparação, e sem comparação o
relatório é um número solto que não convence ninguém. Se a pessoa devolver sem
a aba 4, peça de novo antes de calcular.

Quando o dado vier pelo chat em vez da planilha, tudo bem: transcreva para a
planilha antes de lançar. Não lance direto da conversa: é onde se
perde linha de fatura.

---

## Passo 3: fechamento no app

Abra a CEDER, toque no **+** da barra de baixo, em **Conjunto**, e escolha o tipo.
**O tipo não muda depois.**

| tipo | quando usar |
| --- | --- |
| Evento | compra, festa, vaquinha, transporte: sem fatura e sem contar dias |
| Temporada | viagem, acampamento, espaço alugado: divide por dias, sem fatura; marca os dias fora |
| Moradia, Familiar | casal ou família, até 5 pessoas: uso comum por igual de partida |
| Moradia, Compartilhada | república, coliving, alojamento, flat dividido: uso comum Moderado, Comunal, Temporal ou Livre; marca os dias fora |
| Multi | casa de praia, chalé, lancha: a calculadora completa; cada pessoa escolhe marcar a estadia ou os dias fora |

O tipo não muda o cálculo: muda com o que o conjunto abre e como a tela pergunta a
presença. Na Multi, quem marca estadia e não tem dia marcado conta zero, e isso é
proposital. Cada pessoa troca a sua marcação em Configurar conjunto › Preferências ›
Agenda, sem mudar a dos outros.

Depois do tipo vêm:

- **Nome.** Um que você reconheça daqui a um mês: `República da Serra setembro`, não
  `teste 3`.
- **Moeda.** Não muda depois. Se o grupo tiver gastos em duas moedas, são dois
  conjuntos.
- **Pessoas.** Você entra primeiro; os outros, como **Convidado**, pelo nome e sem
  conta no app. Link e QR code ainda não funcionam para convidar.
- **Itens, despesas e período**, onde o tipo os tem. Dá para deixar para depois.

O painel do conjunto tem uma pasta com **Saldos**, **Despesas**, **Acertos** e
**Relatórios**; embaixo, os lembretes. O menu de cima leva a **Painel**, **Agenda** e
**Pessoas**.

**Quem edita um lançamento** é quem lançou ou quem administra. Se o cliente disser que
"não consegue editar", é isso: peça a uma dessas pessoas, ou duplique, e a cópia passa
a ser dele. O que já foi acertado num período fechado ninguém edita. Cada edição fica
no **Histórico** (nos três pontos), com quem editou, quando e o antes e o depois: é
por ali que se responde "quem mudou esse valor?".

### Lançar e acertar, na ordem

Primeiro se lança tudo; depois, na aba **Acertos**, **Conjunto** passa por cinco
etapas: **Pessoas, Itens, Despesas e Agenda**, que são conferência, e **Fechar**. O
evento e a temporada não têm Itens, e o evento também não tem Agenda.

**As despesas.** Toque no **+** e em **Despesa**. Ela já vem como avulsa; para uma
conta que chega todo mês, troque para **Recorrente** e escolha a conta, ou **+ Outra
conta** para gás, aluguel, condomínio, internet. Diga o que ela mede: **kWh**, **m³**
ou **só valor**. Até 8 contas. O que foi lançado se confere na aba **Despesas**.

A conta de luz tem duas linhas: a **energia elétrica**, com valor e consumo, e a
**iluminação pública**, que não depende de consumo e divide igual. Essa separação é
sua, não da pessoa: ela copia, você interpreta.

Em **Como divide**, **Registros + régua** divide a conta pelo consumo de cada item, e
o que sobra vai pela régua do uso comum. **Calculadora** divide a fatura inteira por
uma regra só, e nenhum item sai dela.

A leitura (De e Até) e o vencimento são obrigatórios. Se a pessoa não mandou as datas,
peça: data chutada gera contagem de dias que não vem de lugar nenhum.

**O período** se ajusta no lápis ao lado do mês, no painel. Tem de 25 a 40 dias (a
temporada, de 2 a 90), e o início não vai mais de 40 dias para trás. **Sem corte**,
ele vai do ciclo que começa primeiro ao que termina por último. **Com corte**, o grupo
escolhe o início e o fim: digite, ou arraste as duas bolinhas da barra. Uma conta que
termina depois do corte aparece com aviso, porque é do período seguinte.

Despesa em aberto de antes do período aparece na etapa **Despesas** do acerto com a
escolha **Entra na conta** ou **Fica de fora**. Pergunte ao cliente se aquilo já foi
acertado no mês anterior; se foi, fica de fora.

**Marque os dias na agenda, um a um.** Com as datas, a divisão por presença passa
a ser exata: o app sabe se duas viagens coincidiram. Sem elas ele precisa supor
que não coincidiram, e avisa em amarelo que supôs. A diferença é dinheiro de
verdade: num ar-condicionado de R$ 300 com duas pessoas fora cinco dias, quem
ficou paga R$ 133,33 se as ausências coincidiram e R$ 116,67 se não.

**Itens.** Ficam em **Configurar conjunto › Preferências › Itens**: o que a casa tem que
gasta luz ou água. Só o que for relevante: um chuveiro que todo mundo usa igual não
muda a divisão; o ar-condicionado de um quarto muda muito. O item **faturado** consome
um recurso que já vem numa fatura (tem teto, porque sai de dentro da conta); o
**tabelado**, só na Multi (lancha, jet ski, gerador), tem preço próprio e soma por
cima. Quem usou se diz em cada **Registro**, pelo **+**; só conta o que cai dentro do
período.

**Quando foi**, numa despesa, não muda a divisão: serve para ela aparecer na agenda e
no histórico.

**A regra de divisão** é da casa, não nossa. A aba 4 da planilha diz como eles dividem
hoje, e esse é o ponto de partida.

**A régua do uso comum** muda-se em Configurar conjunto › Preferências › Uso comum, não
no acerto. Ajuste antes de acertar.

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

Pergunte ao cliente quem pagou cada conta. Pendentes se marcam como pagas na
aba **Acertos**, em **Despesas**.

O que sai de dentro da fatura (geladeira, máquina, chuveiro) **não tem
pagador próprio**. Quem pagou aquilo foi quem pagou a conta de luz.

### Quem cede o centavo

Quando a divisão não fecha em dinheiro, alguém fica com a diferença. A seção
**vem antes** da Divisão, porque a escolha muda aqueles valores.

Escolha a pessoa em **Quem cede**. O R do desenho ganha o ponto, que é a moeda, e o
valor muda na seção seguinte.

**O app não escolhe por ninguém.** Se a casa não decidir, a moeda fica sem dono,
a soma do que cada um deve não bate com o devido (e a tela diz isso), e as
**Transferências ficam travadas**. Não é bug: é a conta estar em aberto.

Então pergunte à casa quem cede, sempre. Vale puxar o assunto: é o momento em
que a casa percebe o que a CEDER está fazendo.

**Se você mexer na régua do uso comum depois, a escolha se desfaz**, porque a régua
muda o resíduo. Escolha de novo.

Quando a divisão fecha redonda, a seção diz *"Fizemos o sistema ceder ;)"* e
não há o que escolher.

---

## Passo 4: ler os alertas antes de enviar

O motor avisa quando alguma coisa não fecha. **Nenhum relatório sai com alerta
vermelho.**

| alerta | o que fazer |
| --- | --- |
| Os itens de consumo passam o valor da fatura | os kWh ou m³ lançados estão altos demais; confira as quantidades |
| Há valor a dividir e nenhum morador cadastrado | faltou cadastrar quem mora |
| Um item está sem ninguém marcado | ou marque alguém, ou apague o item |

E dois avisos amarelos que **devem ir no relatório, não ser escondidos**:

- **Os centavos.** Cem reais entre três pessoas dá 33,33 cada, e três vezes 33,33 são
  99,99. O recado aparece dentro de **Quem cede**, junto da decisão que ele pede.
- **A estimativa de presença.** Só aparece quando os dias **não** foram
  marcados na agenda. Se aparecer, volte à Agenda e marque os dias de
  cada um: o aviso some e a conta fica exata. Não mande relatório com esse
  aviso quando você tem as datas: é trabalho de um minuto.

---

## Passo 5: entregar e pedir o feedback

Exporte pela seção **Exportar** do acerto (PDF ou JPG) ou, depois, pela aba
**Relatórios** do painel, e mande. O cabeçalho diz o tipo do conjunto e se a presença
foi marcada por ausência ou por estadia: quem recebe lê os números conforme isso,
então confira antes de enviar.

O relatório traz quanto cada um deve, **Quem pagou** (cada despesa com quem
desembolsou) e **O acerto** (quanto cada um adiantou e as transferências). Se faltar
decidir quem cede, ele sai dizendo **em aberto**, sem as transferências: volte e feche
o Quem cede antes de enviar.

No envio, diga quatro coisas, nesta ordem:

1. quanto cada pessoa paga;
2. **a diferença em relação a como eles dividiam antes**: é isto que convence;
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
períodos fechados ficam na aba **Relatórios** do painel. Não crie conjunto novo.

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
que você esperava. Se der, use o botão **Baixar** e anexe o arquivo do conjunto:
com ele, qualquer pessoa reproduz o caso exato.

Relatório entregue com número ajustado na mão é o único jeito garantido de
perder a confiança que o motor leva meses construindo.
