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
- **A impressora embutida dos SUNMI não tem fonte B** (testado no P2: ela ignora `ESC M` e `ESC !`). Ao imprimir nela, `print` usa a fonte A e quebra as linhas na largura da fonte A, para o layout não se perder. Impressoras Bluetooth externas costumam aceitar a fonte B.
- Algumas impressoras de 80 mm têm área útil menor. Nesse caso, passe `columns` com a largura da fonte A (por exemplo `columns: 42`); a fonte B é calculada a partir dela.
- Os portáteis SUNMI (linhas V e P) só aceitam bobina de 58 mm. A de 80 mm vale para impressoras Bluetooth externas e aparelhos com impressora de 80 mm.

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
