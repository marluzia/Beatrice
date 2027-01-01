export function autoriaDe(lancamento) {
  return {
    por: lancamento?.lancadoPor ?? lancamento?.autor ?? null,
    em: lancamento?.lancadoEm ?? lancamento?.criadoEm ?? null,
  };
}

export const carimbo = (eu) => ({ lancadoPor: eu ?? null, lancadoEm: new Date().toISOString() });

export const adminsDe = (estado) =>
  Array.isArray(estado?.admins) ? estado.admins : estado?.admin ? [estado.admin] : [];

export function administra(estado, eu) {
  const admins = adminsDe(estado);
  return Boolean(eu) && (admins.length === 0 || admins.includes(eu));
}

export function comAdmin(estado, id, sim) {
  const outros = adminsDe(estado).filter((a) => a !== id);
  if (!sim && outros.length === 0) return estado;
  const { admin: _antigo, ...resto } = estado;
  return { ...resto, admins: sim ? [...outros, id] : outros };
}

export function podeEditar(estado, lancamento, eu) {
  if (lancamento?.fechadoEm) return false;
  const { por } = autoriaDe(lancamento);
  if (!por) return true;
  if (eu) return eu === por || adminsDe(estado).includes(eu);
  return adminsDe(estado).length === 0;
}

export const temRegistroFechado = (item) => (item?.registrosDeUso ?? []).some((r) => r?.fechadoEm);
