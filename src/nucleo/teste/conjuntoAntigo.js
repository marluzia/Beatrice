import { migrarEstado, sanear } from "../persistencia.js";

export const deDuasFaturas = (estado) => sanear(migrarEstado(estado, 9));

export function listaDeCiclos(faturas = {}) {
  const lista = [];
  if (faturas.luz) lista.push({ id: "luz", nome: "Luz", recurso: "kwh", linhas: [], ...faturas.luz });
  if (faturas.agua) lista.push({ id: "agua", nome: "Água", recurso: "m3", linhas: [], ...faturas.agua });
  return lista;
}

export function comContasLigadas(estado) {
  for (const c of estado.ciclos ?? []) c.ativa = true;
  return estado;
}
