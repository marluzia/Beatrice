/**
 * O nome do conjunto virando nome de arquivo. Tira só o que os sistemas de arquivos
 * recusam (`\ / : * ? " < > |` e caracteres de controle) e preserva os acentos.
 */
export function nomeDeArquivo(nome) {
  return (
    String(nome ?? "")
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80) || "conjunto"
  );
}
