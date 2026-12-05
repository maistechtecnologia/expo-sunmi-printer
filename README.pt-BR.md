# expo-sunmi-printer

Impressão de cupons em impressoras térmicas para Expo e React Native no Android:

- **Impressora embutida dos SUNMI** (P2, V2, V2 Pro e outros portáteis com impressora), sem o SDK da SUNMI.
- **Qualquer impressora Bluetooth ESC/POS** pareada com o aparelho (SPP).
- **Um SUNMI como impressora Bluetooth para outros aparelhos**, com o [app ponte](./bridge), opcional.

Você descreve o cupom uma vez, como dados, e a biblioteca gera os comandos ESC/POS para a impressora escolhida.

> Sem vínculo com a SUNMI. "SUNMI" é marca do seu titular e aparece aqui só para indicar compatibilidade.

## Instalação

```sh
npx expo install @maistechtecnologia/expo-sunmi-printer
```

Tem código nativo, então não roda no Expo Go. Use um [development build](https://docs.expo.dev/develop/development-builds/introduction/) ou `npx expo prebuild`.

## Exemplo

```ts
import { print } from '@maistechtecnologia/expo-sunmi-printer';

await print({
  columns: 32, // bobina de 58 mm; 48 para 80 mm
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

Os blocos, as funções e os códigos de erro estão descritos no [README em inglês](./README.md#receipt-blocks).

## Imprimir de outro aparelho pelo SUNMI

O [app ponte](./bridge) roda no SUNMI e faz ele aparecer como uma impressora Bluetooth comum. Pareie o outro aparelho com o SUNMI e imprima com `{ type: 'bluetooth', address }`, por esta biblioteca ou por qualquer app que imprima ESC/POS por Bluetooth.

## Limitações

- **Só Android.** No iOS, apps comuns não têm Bluetooth clássico (SPP).
- **Texto sem acento.** Os acentos são trocados (`São Luís` → `Sao Luis`) para o cupom sair igual em qualquer impressora. A escolha de tabela de caracteres está nos planos.
- **Sem estado da impressora.** O Bluetooth SPP não confirma a impressão, então não dá para saber se acabou o papel. Uma chamada bem-sucedida quer dizer que os dados chegaram.
- Uma impressão por vez em cada aparelho; chamadas simultâneas esperam a vez.

## Licença

MIT © MaisTech Tecnologia
