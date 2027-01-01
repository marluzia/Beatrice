export function nomeDeArquivo(nome) {
  return (
    String(nome ?? "")
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80) || "conjunto"
  );
}
