# expo-sunmi-printer

[![npm version](https://img.shields.io/npm/v/@maistechtecnologia/expo-sunmi-printer)](https://www.npmjs.com/package/@maistechtecnologia/expo-sunmi-printer)
[![npm downloads](https://img.shields.io/npm/dm/@maistechtecnologia/expo-sunmi-printer)](https://www.npmjs.com/package/@maistechtecnologia/expo-sunmi-printer)
[![CI](https://github.com/maistechtecnologia/expo-sunmi-printer/actions/workflows/ci.yml/badge.svg)](https://github.com/maistechtecnologia/expo-sunmi-printer/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Impressão de cupons em impressoras térmicas para Expo e React Native no Android:

- **Impressora embutida dos SUNMI** (P2, V2, V2 Pro e outros portáteis com impressora), pelo serviço de impressão oficial da SUNMI: texto com acentos, tamanho de fonte livre, estado da impressora e confirmação real da impressão.
- **Qualquer impressora Bluetooth ESC/POS** pareada com o aparelho (SPP).
- **Um SUNMI como impressora Bluetooth para outros aparelhos**, com o [app ponte](./bridge), opcional.

Você descreve o cupom uma vez, como dados, e a biblioteca imprime na impressora escolhida: pelo serviço de impressão da SUNMI na embutida, com comandos ESC/POS nas impressoras Bluetooth.

> Sem vínculo com a SUNMI. "SUNMI" é marca do seu titular e aparece aqui só para indicar compatibilidade.

## Estado do projeto

Código aberto sob a licença MIT. Contribuições e relatos de compatibilidade são
bem-vindos; consulte [como contribuir](./CONTRIBUTING.md) (em inglês).

A versão **0.1.0** está disponível no [npm](https://www.npmjs.com/package/@maistechtecnologia/expo-sunmi-printer)
na organização `@maistechtecnologia`. Instale com o comando abaixo.
Para contribuir com a biblioteca, siga o [guia de desenvolvimento](./CONTRIBUTING.md#set-up).

Base de desenvolvimento: Expo SDK 58 / React Native 0.88. Outras versões ainda
não foram verificadas. Consulte os aparelhos efetivamente testados no README.

## Instalação

```sh
npx expo install @maistechtecnologia/expo-sunmi-printer
```

Tem código nativo, então não roda no Expo Go. Use um [development build](https://docs.expo.dev/develop/development-builds/introduction/) ou `npx expo prebuild`.

## Exemplo

```ts
import { print } from '@maistechtecnologia/expo-sunmi-printer';

await print({
  paper: '58mm', // ou '80mm'
  blocks: [
    { type: 'text', text: 'LANCHONETE EXEMPLO', align: 'center', bold: true, size: 'large' },
    { type: 'divider' },
    { type: 'columns', left: '2 x X-Burguer', right: '39,80' },
    { type: 'columns', left: 'TOTAL', right: '39,80', bold: true },
    { type: 'qrcode', data: 'https://example.com/pedido/42' },
  ],
});
```

Sem destino, `print` usa a impressora embutida nos SUNMI. Para uma impressora Bluetooth:

```ts
import { listPairedPrinters, print } from '@maistechtecnologia/expo-sunmi-printer';

const [impressora] = await listPairedPrinters();
await print(cupom, { type: 'bluetooth', address: impressora.address });
```

## Tamanhos de bobina e fontes

| `paper` | Fonte A (padrão) | Fonte B (`font: 'b'`) |
| --- | --- | --- |
| `58mm` (padrão) | 32 caracteres | 42 caracteres |
| `80mm` | 48 caracteres | 64 caracteres |

- A quebra de linha, as colunas, o separador e o texto grande seguem a largura.
- A fonte B é condensada: cabe mais texto por linha, com letra menor. Vale para o cupom todo (`font: 'b'`) ou só para um bloco.
- **A impressora embutida dos SUNMI não tem fonte B** (testado no P2: ela ignora `ESC M` e `ESC !`). Pelo serviço de impressão da SUNMI, `font: 'b'` imprime com tamanho de fonte 18, que cabe os mesmos 42 caracteres na bobina de 58 mm. Sem o serviço (alternativa ESC/POS), os blocos em fonte B saem na fonte A, com quebra na largura da fonte A. Impressoras Bluetooth externas costumam aceitar a fonte B.
- **`fontSize`** (só na impressora embutida): altura da letra em pontos, de 8 a 96, padrão 24. Cabem `columns × 24 / fontSize` caracteres por linha: 16 → 48, 18 → 42, 32 → 24 na bobina de 58 mm. Tem prioridade sobre `font`, e `size: 'large'` dobra o valor. Impressoras Bluetooth e a alternativa ESC/POS ignoram o campo.
- Algumas impressoras de 80 mm têm área útil menor. Nesse caso, passe `columns` com a largura da fonte A (por exemplo `columns: 42`); a fonte B é calculada a partir dela.
- Os portáteis SUNMI (linhas V e P) só aceitam bobina de 58 mm. A de 80 mm vale para impressoras Bluetooth externas e aparelhos com impressora de 80 mm.

## API

Os blocos e todas as funções estão descritos no [README em inglês](./README.md#receipt-blocks). Em resumo:

| Função | O que faz |
| --- | --- |
| `print(cupom, destino?)` | Imprime um cupom. Na impressora embutida, só resolve quando a impressora confirma a impressão. |
| `printRaw(bytes, destino?)` | Envia bytes ESC/POS crus. |
| `getPrinterStatus()` | Estado da impressora embutida: `{ state, code, ready }`, com `state` igual a `ready`, `out-of-paper` (sem papel), `cover-open` (tampa aberta), `overheated` (superaquecida), `initializing`, `error`, `cutter-error`, `no-printer`, … ou `unavailable` sem o serviço de impressão da SUNMI. |
| `hasBuiltInPrinter()` / `getDefaultTarget()` | Indicam se há impressora embutida. |
| `listPairedPrinters()` | Aparelhos Bluetooth pareados que podem ser impressoras. |

Os erros têm `code` (tipo `PrinterErrorCode`). Na impressora embutida: `ERR_OUT_OF_PAPER`, `ERR_COVER_OPEN`, `ERR_OVERHEATED`, `ERR_NO_PRINTER`, `ERR_PRINTER_ERROR` (verificados antes de imprimir), `ERR_PRINT_FAILED` (informado pela impressora, com o código da SUNMI na mensagem) e `ERR_PRINT_TIMEOUT` (sem confirmação em 60 s). No Bluetooth: `ERR_NO_BLUETOOTH`, `ERR_BLUETOOTH_OFF`, `ERR_NOT_PAIRED`, `ERR_INVALID_ADDRESS`, `ERR_PRINT_FAILED`.

```ts
try {
  await print(cupom);
} catch (e) {
  if ((e as { code?: string }).code === 'ERR_OUT_OF_PAPER') alert('Coloque papel e tente de novo.');
}
```

## Como funciona

- **Impressora embutida:** a biblioteca se liga ao serviço de impressão da SUNMI (`woyou.aidlservice.jiuiv5`) com o [SDK oficial da SUNMI](https://central.sonatype.com/artifact/com.sunmi/printerlibrary) (`com.sunmi:printerlibrary`, licença Apache-2.0). Cada cupom vira uma transação: o texto vai em Unicode e a promessa termina com o resultado da própria impressora.
- **Alternativa:** sem o serviço (ou se ele não responder em 3 s), a biblioteca envia ESC/POS para o aparelho Bluetooth virtual `InnerPrinter` (`00:11:22:33:44:55`) que os SUNMI expõem.
- **Impressoras Bluetooth:** ESC/POS por socket Bluetooth (SPP).

## Imprimir de outro aparelho pelo SUNMI

O [app ponte](./bridge) roda no SUNMI e faz ele aparecer como uma impressora Bluetooth comum. Pareie o outro aparelho com o SUNMI e imprima com `{ type: 'bluetooth', address }`, por esta biblioteca ou por qualquer app que imprima ESC/POS por Bluetooth.

## Limitações

- **Só Android.** No iOS, apps comuns não têm Bluetooth clássico (SPP).
- **Texto sem acento no ESC/POS.** Nas impressoras Bluetooth e na alternativa ESC/POS da embutida, os acentos são trocados (`São Luís` → `Sao Luis`) para o cupom sair igual em qualquer impressora. A escolha de tabela de caracteres está nos planos. Pelo serviço de impressão da SUNMI, a embutida imprime os acentos.
- **Estado e confirmação só na embutida.** O Bluetooth SPP não confirma a impressão: nas impressoras Bluetooth (e na alternativa ESC/POS), uma chamada bem-sucedida quer dizer que os dados chegaram, não que saíram no papel, e `getPrinterStatus()` não se aplica.
- **`fontSize` só na embutida.** Impressoras ESC/POS têm fontes fixas (A, B e os multiplicadores de `size`).
- A largura do texto considera letras latinas, que têm metade da largura da altura. Caracteres chineses, japoneses e coreanos ocupam o dobro e quebram a linha mais tarde do que deveriam.
- Uma impressão por vez em cada aparelho; chamadas simultâneas esperam a vez.

## Licença

MIT © MaisTech Tecnologia
