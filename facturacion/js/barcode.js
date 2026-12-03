/* Código de barras Code 128 (juego B) para la referencia interna del documento.
   Tabla de barras tomada de JsBarcode (licencia MIT, © Johan Lindell).
   El código identifica el documento dentro de la aplicación; NO es una
   autorización tributaria ni reemplaza el CUFE (DIAN) o la clave de acceso (SRI). */

const BARS = [11011001100, 11001101100, 11001100110, 10010011000, 10010001100, 10001001100, 10011001000, 10011000100, 10001100100, 11001001000, 11001000100, 11000100100, 10110011100, 10011011100, 10011001110, 10111001100, 10011101100, 10011100110, 11001110010, 11001011100, 11001001110, 11011100100, 11001110100, 11101101110, 11101001100, 11100101100, 11100100110, 11101100100, 11100110100, 11100110010, 11011011000, 11011000110, 11000110110, 10100011000, 10001011000, 10001000110, 10110001000, 10001101000, 10001100010, 11010001000, 11000101000, 11000100010, 10110111000, 10110001110, 10001101110, 10111011000, 10111000110, 10001110110, 11101110110, 11010001110, 11000101110, 11011101000, 11011100010, 11011101110, 11101011000, 11101000110, 11100010110, 11101101000, 11101100010, 11100011010, 11101111010, 11001000010, 11110001010, 10100110000, 10100001100, 10010110000, 10010000110, 10000101100, 10000100110, 10110010000, 10110000100, 10011010000, 10011000010, 10000110100, 10000110010, 11000010010, 11001010000, 11110111010, 11000010100, 10001111010, 10100111100, 10010111100, 10010011110, 10111100100, 10011110100, 10011110010, 11110100100, 11110010100, 11110010010, 11011011110, 11011110110, 11110110110, 10101111000, 10100011110, 10001011110, 10111101000, 10111100010, 11110101000, 11110100010, 10111011110, 10111101110, 11101011110, 11110101110, 11010000100, 11010010000, 11010011100, 1100011101011];

/** Devuelve la secuencia de módulos ('1' barra, '0' espacio) sin zona de silencio. */
export function code128B(texto) {
  const limpio = String(texto).replace(/[^\x20-\x7E]/g, '?');
  const valores = [104];
  for (const ch of limpio) valores.push(ch.charCodeAt(0) - 32);
  let suma = 104;
  for (let i = 1; i < valores.length; i++) suma += valores[i] * i;
  valores.push(suma % 103, 106);
  return valores.map((v) => String(BARS[v])).join('');
}

/** Convierte los módulos en barras {x, w} (en unidades de módulo). */
export function barras(texto) {
  const m = code128B(texto);
  const out = [];
  let i = 0;
  while (i < m.length) {
    if (m[i] === '1') {
      let j = i;
      while (j < m.length && m[j] === '1') j++;
      out.push({ x: i, w: j - i });
      i = j;
    } else i++;
  }
  return { barras: out, modulos: m.length };
}

export function barcodeSVG(texto, alto = 40) {
  const { barras: bs, modulos } = barras(texto);
  const q = 10; // zona de silencio
  const ancho = modulos + q * 2;
  const rects = bs.map((b) => `<rect x="${b.x + q}" y="0" width="${b.w}" height="${alto}"/>`).join('');
  return `<svg class="barcode" viewBox="0 0 ${ancho} ${alto}" preserveAspectRatio="none" role="img" aria-label="Código interno ${texto}" xmlns="http://www.w3.org/2000/svg"><rect width="${ancho}" height="${alto}" fill="#fff"/><g fill="#000">${rects}</g></svg>`;
}
