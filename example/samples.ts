import type { Receipt } from '@maistechtecnologia/expo-sunmi-printer';

const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

export function testPage(device: string): Receipt {
  return {
    blocks: [
      { type: 'text', text: 'PRINTER OK', align: 'center', size: 'large', bold: true },
      { type: 'text', text: 'expo-sunmi-printer', align: 'center' },
      { type: 'divider' },
      { type: 'columns', left: 'Device', right: device },
      { type: 'columns', left: 'Date', right: now() },
      { type: 'text', text: 'normal / bold / underline', bold: true, underline: true },
      { type: 'text', text: 'Tall text', size: 'tall' },
      { type: 'divider' },
      { type: 'text', text: 'Font A: 32 characters per line' },
      { type: 'text', text: '12345678901234567890123456789012' },
      { type: 'divider', font: 'b' },
      { type: 'text', text: 'Font B: 42 characters per line', font: 'b' },
      { type: 'text', text: '123456789012345678901234567890123456789012', font: 'b' },
      { type: 'columns', left: 'Condensed columns', right: '1,234.56', font: 'b' },
      { type: 'divider' },
      { type: 'text', text: 'Acentos: São Luís, Açaí, Coração, Pão, Ônibus, 1º 2ª' },
      { type: 'text', text: 'fontSize 16: 48 characters per line', fontSize: 16 },
      { type: 'text', text: '123456789012345678901234567890123456789012345678', fontSize: 16 },
      { type: 'divider', fontSize: 16 },
      { type: 'text', text: 'fontSize 32', fontSize: 32, bold: true },
    ],
  };
}

const ITEMS = [
  { name: 'Cheeseburger', qty: 2, price: 7.9 },
  { name: 'French fries (medium)', qty: 1, price: 3.5 },
  { name: 'Soda can 350ml', qty: 2, price: 1.8 },
];

export function sampleReceipt(): Receipt {
  const total = ITEMS.reduce((s, i) => s + i.qty * i.price, 0);
  const money = (v: number) => v.toFixed(2);
  return {
    blocks: [
      { type: 'text', text: 'DEMO BURGER CO.', align: 'center', bold: true, size: 'large' },
      { type: 'text', text: '123 Example Street\nOrder #0042 - ' + now(), align: 'center' },
      { type: 'divider' },
      ...ITEMS.flatMap((i) => [
        { type: 'text' as const, text: i.name },
        { type: 'columns' as const, left: `  ${i.qty} x ${money(i.price)}`, right: money(i.qty * i.price) },
      ]),
      { type: 'divider' },
      { type: 'columns', left: 'TOTAL', right: money(total), bold: true },
      { type: 'columns', left: 'Paid (card)', right: money(total) },
      { type: 'feed', lines: 1 },
      { type: 'qrcode', data: 'https://github.com/maistechtecnologia/expo-sunmi-printer', size: 5 },
      { type: 'text', text: 'Thank you!', align: 'center' },
    ],
  };
}

/** Brazilian NFC-e layout sample with fake data. Not a fiscal document. */
export function nfceSample(): Receipt {
  return {
    blocks: [
      { type: 'text', text: 'LANCHONETE EXEMPLO LTDA', align: 'center', bold: true },
      { type: 'text', text: 'CNPJ 00.000.000/0001-00\nRua Exemplo, 123 - Centro', align: 'center' },
      { type: 'divider' },
      { type: 'text', text: 'DANFE NFC-e - Documento Auxiliar da Nota Fiscal de Consumidor Eletrônica', align: 'center' },
      { type: 'text', text: 'EMITIDA EM AMBIENTE DE HOMOLOGAÇÃO\nSEM VALOR FISCAL', align: 'center', bold: true },
      { type: 'divider' },
      { type: 'text', text: '1 X-BURGUER' },
      { type: 'columns', left: '  2 UN x 19,90', right: '39,80' },
      { type: 'text', text: '2 REFRIGERANTE LATA' },
      { type: 'columns', left: '  1 UN x 6,00', right: '6,00' },
      { type: 'divider' },
      { type: 'columns', left: 'VALOR A PAGAR R$', right: '45,80', bold: true },
      { type: 'columns', left: 'Dinheiro', right: '50,00' },
      { type: 'columns', left: 'Troco R$', right: '4,20' },
      { type: 'divider' },
      { type: 'text', text: 'CONSUMIDOR NÃO IDENTIFICADO', align: 'center' },
      { type: 'qrcode', data: 'https://example.com/nfce?p=SEM-VALOR-FISCAL' },
    ],
  };
}
