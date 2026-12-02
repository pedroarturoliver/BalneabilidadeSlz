// Importa direto de /lib para evitar o "modo debug" do pdf-parse 1.x,
// que tenta abrir um arquivo de teste quando importado pelo index.
import pdfParse from 'pdf-parse/lib/pdf-parse.js';

/** Extrai o texto bruto de um PDF. */
export async function extractText(buffer) {
  const { text } = await pdfParse(buffer);
  return text;
}
