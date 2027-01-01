import type { Morador, MoradorId } from "./tipos.ts";

export type DiasContados = Record<MoradorId, number>;

export function diasContadosEm(
  moradores: Morador[],
  diasDoCiclo: number,
  diasFora: (m: Morador) => number,
): DiasContados {
  const contados: DiasContados = {};

  for (const m of moradores) {
    const ausente = Number.isFinite(diasFora(m)) ? diasFora(m) : 0;
    contados[m.id] = Math.max(0, Math.min(diasDoCiclo, diasDoCiclo - ausente));
  }

  return contados;
}

export function mesmaContagem(
  moradores: Morador[],
  a: { dias: number; contados: DiasContados },
  b: { dias: number; contados: DiasContados },
): boolean {
  return a.dias === b.dias && moradores.every((m) => a.contados[m.id] === b.contados[m.id]);
}

export const somaDosDias = (moradores: Morador[], contados: DiasContados): number =>
  moradores.reduce((s, m) => s + contados[m.id], 0);
