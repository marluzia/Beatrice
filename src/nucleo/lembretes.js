// Os lembretes (listas e notas) e o que se lê deles fora do dinheiro.
//
// Todo lembrete tem duas datas: a de lançamento (`lancadoEm`, quando alguém o
// escreveu) e a agendada (`data`, o dia em que ele aparece na agenda e vira
// notificação). Sem data agendada, ela é o dia do lançamento.
//
// Todo lembrete pode marcar pessoas (`pessoas`): a notificação vai para elas.
// Sem ninguém marcado, vai para todo o grupo.
//
// O vínculo com um registro de uso mora no REGISTRO (`registro.nota`), não no
// lembrete: um registro pode apontar para um lembrete (lista ou nota); o
// lembrete não aponta para registro nenhum.

/**
 * O dia local de um instante: `lancadoEm` é guardado em UTC ("…T01:30Z"), e
 * às 22h30 de 27/11 em Brasília já é 28/11 em UTC. O dia é o do aparelho.
 * Uma data pura ("AAAA-MM-DD") vale como está.
 */
function diaLocal(instante) {
  if (typeof instante !== "string" || instante.length < 10) return null;
  if (instante.length === 10) return instante;
  const d = new Date(instante);
  if (Number.isNaN(d.getTime())) return instante.slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Títulos e textos de lembrete (nome da lista, itens, texto da nota) têm até 50 caracteres. */
export const MAXIMO_DO_LEMBRETE = 50;

/** O título de um lembrete: o nome da lista ou o texto da nota. */
export const tituloDoLembrete = (l) => (l?.tipo === "lista" ? l.titulo || "Lista sem nome" : l?.texto || "Nota em branco");

/** O dia em que o lembrete aparece na agenda: o agendado ou, sem ele, o do lançamento. */
export function dataAgendada(l) {
  if (!l) return null;
  if (typeof l.data === "string" && l.data) return l.data;
  return diaLocal(l.lancadoEm ?? l.criadoEm);
}

/** O dia do lançamento, como "AAAA-MM-DD" (no fuso do aparelho). */
export const dataDeLancamento = (l) => diaLocal(l?.lancadoEm ?? l?.criadoEm);

/** Quem o lembrete marcou (ids). */
export const pessoasDoLembrete = (l) => (Array.isArray(l?.pessoas) ? l.pessoas : []);

/** Os lembretes fixados no quadro do painel, o mais novo primeiro. */
export const fixadosDe = (estado) =>
  (estado?.lembretes ?? [])
    .filter((l) => l?.fixado === true)
    .sort((a, b) => String(b.lancadoEm ?? b.criadoEm ?? "").localeCompare(String(a.lancadoEm ?? a.criadoEm ?? "")));

/**
 * O que está pregado no quadro do painel, o mais novo primeiro: os lembretes
 * fixados (post-it amarelo: o título) e os registros de uso fixados (nota azul:
 * a data, o nome do item). Cada um com quem lançou (`por`).
 */
export function noQuadro(estado) {
  const quando = (x) => String(x?.lancadoEm ?? x?.criadoEm ?? "");
  const lembretes = fixadosDe(estado).map((l) => ({
    chave: `l-${l.id}`,
    cor: "amarelo",
    titulo: tituloDoLembrete(l),
    detalhe: null,
    por: l.lancadoPor ?? l.autor ?? null,
    quando: quando(l),
    ref: { tipo: "lembrete", id: l.id },
  }));
  const registros = (estado?.itens ?? []).flatMap((i) =>
    (i.registrosDeUso ?? [])
      .filter((r) => r?.fixado === true)
      .map((r) => ({
        chave: `r-${i.id}-${r.id}`,
        cor: "azul",
        titulo: i.nome?.trim() || "Item",
        detalhe: r.data ? `${r.data.slice(8, 10)}/${r.data.slice(5, 7)}` : null,
        por: r.lancadoPor ?? null,
        quando: quando(r),
        ref: { tipo: "registro", item: i.id, id: r.id },
      })),
  );
  return [...lembretes, ...registros].sort((a, b) => b.quando.localeCompare(a.quando));
}

/**
 * Quanto um bilhete do quadro ocupa, em linhas: o título quebra a cada ~16
 * letras (até 50: 4 linhas), mais a data (na nota azul), o nome e o respiro.
 */
const LETRAS_POR_LINHA = 16;
export const alturaDoBilhete = (b) => Math.min(4, Math.max(1, Math.ceil(String(b.titulo ?? "").length / LETRAS_POR_LINHA))) + (b.detalhe ? 1 : 0) + 2;
/** O bilhete mais alto: 50 letras (4 linhas), a data, o nome e o respiro. */
export const ALTURA_MAXIMA_DO_BILHETE = 4 + 1 + 2;
/** No quadro fechado ficam no máximo oito bilhetes fixados. */
export const MAXIMO_NO_QUADRO = 8;
/** E ele cabe até oito bilhetes do tamanho máximo, em duas colunas (quatro em cada). */
export const ALTURA_DO_QUADRO = 4 * ALTURA_MAXIMA_DO_BILHETE;

/**
 * Os bilhetes nas duas colunas do quadro (cada um vai para a coluna mais
 * baixa). Fechado, cada coluna para antes de passar da altura do quadro, e o
 * resto fica escondido (o "…" abre).
 */
export function colunasDoQuadro(bilhetes, aberto = false) {
  const colunas = [
    { itens: [], altura: 0 },
    { itens: [], altura: 0 },
  ];
  let escondidos = 0;
  for (const b of bilhetes) {
    const h = alturaDoBilhete(b);
    const c = colunas[0].altura <= colunas[1].altura ? colunas[0] : colunas[1];
    const mostrados = colunas[0].itens.length + colunas[1].itens.length;
    if (!aberto && (mostrados >= MAXIMO_NO_QUADRO || c.altura + h > ALTURA_DO_QUADRO)) {
      escondidos += 1;
      continue;
    }
    c.itens.push(b);
    c.altura += h;
  }
  return { colunas: colunas.map((c) => c.itens), escondidos };
}

/** O lembrete é para esta pessoa: ela foi marcada, ou ninguém foi. Sem saber quem é você, é para você. */
export function lembreteParaMim(l, eu) {
  const marcadas = pessoasDoLembrete(l);
  return marcadas.length === 0 || !eu || marcadas.includes(eu);
}

/** Os lembretes do conjunto (listas e notas), para um registro apontar. */
export const notasDe = (estado) => (estado?.lembretes ?? []).filter((l) => l && (l.tipo === "nota" || l.tipo === "lista"));

/** O lembrete a que um registro aponta (`registro.nota`), se ele ainda existe. */
export const notaDoRegistro = (estado, r) => (r?.nota ? notasDe(estado).find((l) => l.id === r.nota) ?? null : null);

/** Os registros (com o item de cada um) que apontam para esta nota. */
export function registrosDaNota(estado, idDaNota) {
  const achados = [];
  for (const item of estado?.itens ?? []) {
    for (const r of item.registrosDeUso ?? []) if (r?.nota === idDaNota) achados.push({ item, registro: r });
  }
  return achados;
}

/**
 * Conjuntos de antes guardavam o vínculo na nota (`nota.registro`, o id de
 * um item). Ele passa para os registros daquele item no dia da nota (ou, sem
 * dia, para nenhum: não dá para saber qual era). O que já está no registro
 * fica; vínculo para uma nota que não existe mais some.
 */
export function vinculosNosRegistros(itens, lembretesAntigos, lembretes) {
  const notas = new Set(lembretes.filter((l) => l && (l.tipo === "nota" || l.tipo === "lista")).map((l) => l.id));
  const antigos = (Array.isArray(lembretesAntigos) ? lembretesAntigos : []).filter(
    (l) => l && l.tipo !== "lista" && typeof l.registro === "string" && typeof l.data === "string" && notas.has(l.id),
  );
  return itens.map((item) => {
    if (!Array.isArray(item.registrosDeUso) || item.registrosDeUso.length === 0) return item;
    return {
      ...item,
      registrosDeUso: item.registrosDeUso.map((r) => {
        if (!r || typeof r !== "object") return r;
        if (typeof r.nota === "string" && notas.has(r.nota)) return r;
        const antiga = antigos.find((l) => l.registro === item.id && l.data === r.data);
        const { nota: _fora, ...sem } = r;
        return antiga ? { ...sem, nota: antiga.id } : sem;
      }),
    };
  });
}
