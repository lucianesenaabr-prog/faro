// FARO: Filtro Antifraude de Risco em Operações. Time LAS (Linha de Alerta e Segurança).
// Tudo roda no navegador. Nenhum dado sai do seu aparelho.
// Para mudar o comportamento, edite REGRAS e os LIMITES abaixo.

// ===== LIMITES DO SEMÁFORO (soma dos pesos) =====
const LIMITE_AMARELO = 3; // de 3 a 5 pontos = amarelo
const LIMITE_VERMELHO = 6; // 6 pontos ou mais = vermelho

// ===== REGRAS =====
// peso: quanto pesa no risco | sinal: nome curto | explica: o motivo, em linguagem simples
// re: expressão que procura o sinal no texto (também serve para sublinhar a mensagem)
// teste: usado quando o sinal vem dos campos de valor e saldo | exige: condição extra
// ctx = { t: texto sem acento e em minúsculas, combinado, pago, caiu }
const RE_PRESSA = /urgente|agora mesmo|agora|rapido|rapidinho|preciso hoje|senao vou cancelar|ja ja|imediato/;
const REGRAS = [
  { id: "pressa", peso: 2, sinal: "Pressa e pressão",
    explica: "Golpista tem pressa para você não conferir nada. Cliente de verdade espera você olhar o saldo.",
    re: new RegExp(RE_PRESSA.source) },
  { id: "devolucao", peso: 3, sinal: "Pedido de estorno ou devolução",
    explica: "O golpe mais comum: dizer que pagou a mais ou errado e pedir o dinheiro de volta.",
    re: /estorn\w*|devolv\w*|devolu\w*|mandei a mais|paguei a mais|paguei errado|transferi errado|troco de volta/ },
  { id: "terceiro", peso: 3, sinal: "Devolução para outra conta ou chave",
    explica: "Quem pagou de verdade pede o dinheiro de volta na mesma conta. Pedir outra conta é sinal forte de golpe.",
    re: /outra conta|outra chave|chave diferente|conta de terceiro|conta d[aeo] (minha|meu) \w+/ },
  { id: "valor_maior", peso: 3, sinal: "Valor pago maior que o combinado",
    explica: "Pagar a mais e pedir o troco é o truque clássico. Compare com o valor combinado.",
    teste: (c) => c.combinado !== null && c.pago !== null && c.pago > c.combinado },
  { id: "sem_saldo", peso: 3, sinal: "Dinheiro não apareceu no seu app",
    explica: "Se não entrou no saldo, não foi pago, mesmo que exista um comprovante. Print é fácil de falsificar.",
    teste: (c) => c.caiu === "nao" },
  { id: "comprovante", peso: 1, sinal: "Comprovante ou print como prova",
    explica: "O comprovante do pagador não prova que o dinheiro chegou. Só o seu app do banco prova.",
    re: /comprovante|print|ja paguei|ja fiz o pix|enviei o pix/ },
  { id: "link_suspeito", peso: 3, sinal: "Link encurtado ou parecido com banco/governo",
    explica: "Links encurtados escondem o destino. Sites falsos imitam bancos e órgãos do governo para roubar seus dados.",
    re: /(?:bit\.ly|tinyurl\.com|cutt\.ly|is\.gd|goo\.gl)\S*|t\.co\/\S*|[a-z0-9.\-]*(?:gov|banco|bradesco|itau|nubank|caixa|santander)[a-z0-9.\-]*\.(?:xyz|top|click|site|online|info|shop|link|icu)\S*/ },
  { id: "link_qualquer", peso: 1, sinal: "Mensagem com link",
    explica: "Não clique em links vindos de quem você não conhece. Confira tudo direto no app do banco.",
    re: /https?:\/\/\S+|www\.\S+/ },
  { id: "codigo", peso: 4, sinal: "Pedido de código, senha ou dados do cartão",
    explica: "Nenhum banco, cliente ou plataforma legítima pede senha, token ou código de SMS. Quem pede quer entrar na sua conta.",
    re: /codigo|senha|token|cvv|dados do cartao|numero do cartao|sms|verificacao/ },
  { id: "suporte_falso", peso: 3, sinal: "Diz ser do suporte do banco",
    explica: "Golpistas se passam por atendentes. O banco de verdade não chama para pedir dados ou liberar Pix.",
    re: /suporte do banco|central do banco|aqui e do banco|atendente do banco|gerente do banco|equipe do banco/ },
  { id: "outro_canal", peso: 2, sinal: "Pede para continuar em outro canal",
    explica: "Levar a conversa para outro app dificulta o registro e deixa você sem prova para denunciar.",
    re: /telegram|me chama no|chama no (whatsapp|zap)|fala comigo no|outro numero|outro canal|sai do app/ },
  { id: "erro_banco", peso: 2, sinal: "Culpa um erro do banco ou diz que o Pix está processando",
    explica: "Pix cai na hora. \"Em processamento\", \"agendado\" ou \"travou\" costuma ser desculpa para você agir antes de conferir.",
    re: /erro (do|no) (banco|app|sistema)|pix agendado|processamento|processando|travou|travado|ainda vai cair|vai cair/ },
  { id: "texto_apressado", peso: 2, sinal: "Texto atropelado, com pressa",
    explica: "Muitas exclamações ou letras repetidas junto com pressa é um jeito de causar ansiedade.",
    re: /(.)\1{2,}|!{2,}|\?{2,}/, exige: (c) => RE_PRESSA.test(c.t) },
];

const PASSOS = {
  verde: [
    "Mesmo assim, confira o valor no app do seu banco antes de entregar o pedido.",
    "Entregue só depois de ver a entrada no seu saldo.",
    "Guarde a conversa até o fim do pedido.",
  ],
  amarelo: [
    "Pare e confira o saldo direto no app do seu banco, nunca pelo print.",
    "Não devolva nenhum valor e não entregue o pedido até confirmar a entrada.",
    "Não clique em links e não passe códigos nem senhas.",
    "Se a dúvida continuar, ligue para o número oficial do seu banco, o do app ou do cartão.",
  ],
  vermelho: [
    "Não devolva nada e não entregue o pedido.",
    "Confira o saldo no app do banco. Se o dinheiro não entrou, não houve pagamento.",
    "Não clique em links e não passe códigos, senhas ou dados do cartão.",
    "Guarde prints da conversa, do comprovante e do perfil da pessoa.",
    "Avise o seu banco pelo canal oficial e registre um boletim de ocorrência (pode ser online).",
    "Bloqueie o contato e avise outros vendedores que você conhece.",
  ],
};
const RESUMOS = {
  verde: ["Sem sinais de golpe", "Siga com cuidado"],
  amarelo: ["Atenção, confira antes de agir", "Confira o saldo no app"],
  vermelho: ["Golpe provável, não devolva nada", "Não devolva, não entregue"],
};

const EXEMPLOS = [
  { nome: "pedido normal", texto: "Oi, boa tarde! Vou querer o bolo de 2kg para sábado. Já fiz o Pix de R$ 90,00 para a chave da loja. Pode conferir quando puder.", combinado: "90,00", pago: "90,00", caiu: "sim" },
  { nome: "retirada", texto: "Bom dia! Paguei o pedido 214 pelo Pix, o valor é R$ 45,00. Posso retirar amanhã de manhã?", combinado: "45,00", pago: "45,00", caiu: "sim" },
  { nome: "pix processando", texto: "Oi, fiz o Pix agora, pode conferir? Está em processamento no meu app, mas já saiu da minha conta.", combinado: "120,00", pago: "120,00", caiu: "nao_sei" },
  { nome: "pagou a mais", texto: "URGENTE!!! Mandei R$ 500 a mais sem querer. Devolve agora o troco na conta da minha esposa, o comprovante está aqui: bit.ly/comp-9x2", combinado: "150,00", pago: "500,00", caiu: "nao" },
  { nome: "falso suporte", texto: "Olá, aqui é do suporte do banco. Seu Pix ficou travado. Para liberar, me passe o código que chegou por SMS e fale comigo no Telegram.", combinado: "", pago: "", caiu: "nao_sei" },
];

// ===== FUNÇÕES AUXILIARES =====
const $ = (id) => document.getElementById(id);
// Tira acentos letra por letra (assim o tamanho do texto não muda) e deixa em minúsculas.
function semAcento(s) {
  return s.split("").map((c) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "")).join("").toLowerCase();
}
// Converte "1.234,56" ou "150" em número. Vazio ou inválido vira null.
function lerValor(s) {
  const n = parseFloat(s.replace(/[^\d,.]/g, "").replace(/\./g, "").replace(",", "."));
  return isNaN(n) ? null : n;
}
function aplica(r, ctx) {
  const ok = r.teste ? r.teste(ctx) : new RegExp(r.re.source).test(ctx.t);
  return ok && (!r.exige || r.exige(ctx));
}

// ===== ANÁLISE =====
function analisar(texto, combinado, pago, caiu) {
  const orig = texto.normalize("NFC");
  const ctx = { t: semAcento(orig), combinado: lerValor(combinado), pago: lerValor(pago), caiu };
  const achadas = REGRAS.filter((r) => aplica(r, ctx));
  const pontos = achadas.reduce((s, r) => s + r.peso, 0);
  let nivel = pontos >= LIMITE_VERMELHO ? "vermelho" : pontos >= LIMITE_AMARELO ? "amarelo" : "verde";
  // Regra especial: pedido de devolução + dinheiro que não entrou = vermelho direto.
  if (ctx.caiu === "nao" && achadas.some((r) => r.id === "devolucao")) nivel = "vermelho";
  return { nivel, pontos, achadas, orig, t: ctx.t };
}

// Acha os trechos do texto para sublinhar (cada trecho leva o número do sinal).
function trechos(res) {
  if (res.t.length !== res.orig.length) return [];
  const lista = [];
  res.achadas.forEach((r, i) => {
    if (!r.re) return;
    for (const m of res.t.matchAll(new RegExp(r.re.source, "g"))) {
      if (m[0].length) lista.push({ a: m.index, b: m.index + m[0].length, n: i + 1 });
    }
  });
  lista.sort((x, y) => x.a - y.a || y.b - x.b);
  const fim = [];
  lista.forEach((s) => {
    const u = fim[fim.length - 1];
    if (u && s.a < u.b) { if (s.b > u.b) u.b = s.b; } else fim.push({ ...s });
  });
  return fim;
}

// ===== TELA =====
function desenharMensagem(res) {
  const box = $("msg-marcada");
  box.textContent = "";
  box.className = "msg" + (res.nivel === "amarelo" ? " nivel-amarelo-msg" : "");
  if (!res.orig) { box.textContent = "(nenhuma mensagem digitada: a análise usou só os campos de valor e saldo)"; return; }
  let pos = 0;
  trechos(res).forEach((s) => {
    if (s.a > pos) box.appendChild(document.createTextNode(res.orig.slice(pos, s.a)));
    const m = document.createElement("mark");
    m.appendChild(document.createTextNode(res.orig.slice(s.a, s.b)));
    const sup = document.createElement("sup");
    sup.textContent = s.n;
    m.appendChild(sup);
    box.appendChild(m);
    pos = s.b;
  });
  if (pos < res.orig.length) box.appendChild(document.createTextNode(res.orig.slice(pos)));
}

function animarPipeline(nivel) {
  const nos = [1, 2, 3, 4, 5].map((i) => $("n" + i));
  nos.forEach((n) => (n.setAttribute("class", "no")));
  const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  nos.forEach((n, i) => {
    const acende = () => n.setAttribute("class", i === 4 ? "no fim-" + nivel : "no on");
    parado ? acende() : setTimeout(acende, 140 * (i + 1));
  });
}

function mostrar(res) {
  const [titulo, acao] = RESUMOS[res.nivel];
  $("saida").className = "painel saida nivel-" + res.nivel;
  $("titulo-resultado").textContent = titulo;
  ["vermelha", "amarela", "verde"].forEach((c) => ($("luz-" + c).className = ""));
  const luz = { vermelho: "vermelha", amarelo: "amarela", verde: "verde" }[res.nivel];
  $("luz-" + luz).className = "acesa-" + luz;
  $("o-semaforo").textContent = res.nivel;
  $("o-pontos").textContent = res.pontos + " (amarelo a partir de " + LIMITE_AMARELO + ", vermelho a partir de " + LIMITE_VERMELHO + ")";
  $("o-sinais").textContent = res.achadas.length ? res.achadas.length + " encontrados" : "nenhum";
  $("o-acao").textContent = acao;

  desenharMensagem(res);
  const sinais = $("sinais");
  sinais.textContent = "";
  if (!res.achadas.length) {
    const li = document.createElement("li");
    li.textContent = "Nenhum sinal encontrado nas regras desta ferramenta. Isso não é garantia: confirme o saldo no app do banco.";
    sinais.appendChild(li);
  }
  res.achadas.forEach((r) => {
    const li = document.createElement("li");
    const forte = document.createElement("strong");
    forte.textContent = r.sinal + ". ";
    li.appendChild(forte);
    li.appendChild(document.createTextNode(r.explica));
    sinais.appendChild(li);
  });
  const passos = $("passos");
  passos.textContent = "";
  PASSOS[res.nivel].forEach((p) => {
    const li = document.createElement("li");
    li.textContent = p;
    passos.appendChild(li);
  });
  $("detalhe").hidden = false;
  animarPipeline(res.nivel);
}

function rodarAnalise() {
  const texto = $("texto").value.trim();
  if (!texto && !$("combinado").value && !$("pago").value && $("caiu").value === "nao_sei") {
    $("aviso").textContent = "Cole a mensagem ou preencha algum campo para analisar.";
    return;
  }
  $("aviso").textContent = "";
  mostrar(analisar(texto, $("combinado").value, $("pago").value, $("caiu").value));
}

function carregarExemplo(i) {
  const e = EXEMPLOS[i];
  $("texto").value = e.texto;
  $("combinado").value = e.combinado;
  $("pago").value = e.pago;
  $("caiu").value = e.caiu;
  document.querySelectorAll("#exemplos button").forEach((b, j) => b.classList.toggle("ativo", j === i));
  rodarAnalise();
}

// Botões de exemplo
EXEMPLOS.forEach((e, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = e.nome;
  b.addEventListener("click", () => carregarExemplo(i));
  $("exemplos").appendChild(b);
});
let proximo = 3; // o primeiro exemplo do botão do topo já mostra um golpe
$("exemplo-hero").addEventListener("click", () => {
  carregarExemplo(proximo);
  proximo = (proximo + 1) % EXEMPLOS.length;
  $("analise").scrollIntoView({ behavior: "smooth", block: "start" });
});
$("analisar").addEventListener("click", rodarAnalise);
$("limpar").addEventListener("click", () => {
  ["texto", "combinado", "pago"].forEach((id) => ($(id).value = ""));
  $("caiu").value = "nao_sei";
  $("aviso").textContent = "";
  $("detalhe").hidden = true;
  $("saida").className = "painel saida";
  $("titulo-resultado").textContent = "Aguardando mensagem";
  ["vermelha", "amarela", "verde"].forEach((c) => ($("luz-" + c).className = ""));
  ["o-semaforo", "o-pontos", "o-sinais", "o-acao"].forEach((id) => ($(id).textContent = "—"));
  [1, 2, 3, 4, 5].forEach((i) => $("n" + i).setAttribute("class", "no"));
  document.querySelectorAll("#exemplos button").forEach((b) => b.classList.remove("ativo"));
});
