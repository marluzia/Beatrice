// Quem lançou o quê, e quando. Vale para os quatro tipos de lançamento:
// despesa avulsa (item), despesa cíclica (a fatura de um ciclo), registro de
// uso e lembrete. Cada um guarda `lancadoPor` (o id da pessoa) e `lancadoEm`
// (ISO). O que foi lançado antes de existir autoria fica sem autor; os
// lembretes antigos tinham `autor` e `criadoEm`, e os itens, `criadoEm`.

/** Quem lançou e quando, de qualquer lançamento (com os nomes antigos). */
export function autoriaDe(lancamento) {
  return {
    por: lancamento?.lancadoPor ?? lancamento?.autor ?? null,
    em: lancamento?.lancadoEm ?? lancamento?.criadoEm ?? null,
  };
}

/** O carimbo de um lançamento novo: quem é você neste conjunto, e agora. */
export const carimbo = (eu) => ({ lancadoPor: eu ?? null, lancadoEm: new Date().toISOString() });

/** Quem administra o conjunto: uma ou mais pessoas (antes era uma só, em `admin`). */
export const adminsDe = (estado) =>
  Array.isArray(estado?.admins) ? estado.admins : estado?.admin ? [estado.admin] : [];

/** Esta pessoa administra o conjunto? Sem nenhum admin, qualquer um que disse quem é. */
export function administra(estado, eu) {
  const admins = adminsDe(estado);
  return Boolean(eu) && (admins.length === 0 || admins.includes(eu));
}

/** Põe ou tira alguém dos admins. O último não sai: o conjunto não fica sem ninguém. */
export function comAdmin(estado, id, sim) {
  const outros = adminsDe(estado).filter((a) => a !== id);
  if (!sim && outros.length === 0) return estado;
  const { admin: _antigo, ...resto } = estado;
  return { ...resto, admins: sim ? [...outros, id] : outros };
}

/**
 * Quem pode editar um lançamento: quem lançou e os admins do conjunto. O que
 * não tem autor (veio de antes) qualquer um edita; e, enquanto ninguém disse
 * quem é e o conjunto não tem admin, não há de quem proteger. O que é de um
 * período já acertado (`fechadoEm`) ninguém altera.
 */
export function podeEditar(estado, lancamento, eu) {
  if (lancamento?.fechadoEm) return false;
  const { por } = autoriaDe(lancamento);
  if (!por) return true;
  if (eu) return eu === por || adminsDe(estado).includes(eu);
  return adminsDe(estado).length === 0;
}

/** O item tem registro de um período já acertado? Então não se exclui: o registro iria junto. */
export const temRegistroFechado = (item) => (item?.registrosDeUso ?? []).some((r) => r?.fechadoEm);
