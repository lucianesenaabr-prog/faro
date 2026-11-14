# FARO: Filtro Antifraude de Risco em Operações

Time **LAS** (Linha de Alerta e Segurança). Projeto do **Hack Brasil 2026**, trilha **Pagamentos & finanças**.

## O problema
Comerciantes recebem "comprovantes" falsos, pedidos de estorno e mensagens de falsos atendentes de banco. O golpe mais comum: o "cliente" diz que pagou a mais e pede o troco de volta, mas o dinheiro nunca entrou. O comerciante devolve o próprio dinheiro.

## O que faz
O comerciante cola a mensagem e, se quiser, informa o valor combinado, o valor que o "cliente" diz ter pago e se o dinheiro apareceu no app do banco. O site mostra um semáforo grande (verde, amarelo ou vermelho), a mensagem com os sinais sublinhados e numerados, a explicação de cada sinal e o que fazer agora.

## Como funciona
Regras fixas em JavaScript puro. Cada sinal tem um peso e a soma define a cor:

| Pontos | Resultado |
|---|---|
| 0 a 2 | Verde: sem sinais de golpe |
| 3 a 5 | Amarelo: atenção, confira antes de agir |
| 6 ou mais | Vermelho: golpe provável |

Regra especial: pedido de devolução + "dinheiro não apareceu no saldo" vai direto para vermelho.

Sinais verificados: pressa, pedido de estorno, devolução para outra conta, valor pago maior que o combinado, dinheiro que não entrou, comprovante como prova, link encurtado ou falso, pedido de código ou senha, falso suporte do banco, mudança de canal, "erro do banco" ou "processando" e texto atropelado. As regras ficam no topo do `app.js` (lista `REGRAS`) e são fáceis de editar.

## Privacidade
Tudo roda no navegador. Não há servidor, banco de dados, login nem IA. Nada do que é digitado sai do aparelho. Todos os exemplos são fictícios.

## Limites
- Regras fixas podem errar: um golpe novo pode passar e uma mensagem verdadeira pode receber alerta.
- Lê só texto digitado, não imagens nem prints.
- Não substitui a confirmação do saldo no app do banco.

## Como rodar
Abra o `index.html` no navegador. Não precisa instalar nada.

## Como publicar no GitHub Pages
1. Crie um repositório **novo e público** no GitHub (nome sugerido: `faro`).
2. Envie `index.html`, `style.css`, `app.js` e `README.md`.
3. Em **Settings > Pages**, em "Branch", escolha `main` e a pasta `/ (root)`, e salve.
4. Em 1 a 2 minutos o site fica em `https://SEU-USUARIO.github.io/faro/`.

## Hack Brasil 2026
Repositório criado depois de 4/11 às 21h, com código novo. Sem commits entre 30/11 às 23h59 e a final de 12/12.
