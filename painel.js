import * as B from "./backend.js";
import { QUESTOES } from "./questoes.js";

const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, "0");
const LIMITE_SEM_SINAL = 150 * 1000;

let sessoes = [];
let conhecidos = null;
let ordem = { campo: "entrada", dir: -1 };
let cancelar = null;
let detalheUid = null;
let cancelarAbertura = null;
let abertaAgora = null;
let timerConfirma = null;

function mostrar(id) {
  for (const t of ["tela-config", "tela-login", "tela-painel"]) $("#" + t).hidden = t !== id;
}

/* ---------- formatação ---------- */

const fmtHora = (ms) => (ms ? new Date(ms).toLocaleTimeString("pt-BR") : "");
const fmtDataHora = (ms) => (ms ? new Date(ms).toLocaleString("pt-BR") : "");

function relativo(ms) {
  if (!ms) return "";
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `há ${s}s`;
  if (s < 3600) return `há ${Math.round(s / 60)} min`;
  return `há ${Math.round(s / 3600)} h`;
}

function situacao(s) {
  if (s.status === "enviada") return { chave: "enviada", texto: "Enviada" };
  if (s.ultimaAtividade && Date.now() - s.ultimaAtividade <= LIMITE_SEM_SINAL) return { chave: "online", texto: "Na prova" };
  return { chave: "sem-sinal", texto: "Sem sinal" };
}

const palavras = (t) => (t.trim().match(/\S+/g) || []).length;

function respondidas(s) {
  const n = QUESTOES.filter((q) => s.respostas[q.n]).length;
  return { n, redacao: s.redacaoFinal.trim().length > 0 };
}

function gabaritoValido() {
  const g = $("#gabarito").value.trim().toUpperCase();
  return /^[A-E]{12}$/.test(g) ? g : null;
}

function acertos(s, gab) {
  if (!gab) return null;
  return QUESTOES.filter((q, i) => s.respostas[q.n] === gab[i]).length;
}

/* ---------- tabela ---------- */

function ordenar(lista) {
  const { campo, dir } = ordem;
  const chave = {
    nome: (s) => s.nome.toLocaleLowerCase("pt-BR"),
    sit: (s) => ({ online: 0, "sem-sinal": 1, enviada: 2 }[situacao(s).chave]),
    entrada: (s) => s.entrada || 0,
    saidas: (s) => s.saidas,
    bloqueios: (s) => s.bloqueios,
    acertos: (s) => { const a = acertos(s, gabaritoValido()); return a === null ? -1 : a; },
  }[campo];
  return [...lista].sort((a, b) => {
    const x = chave(a), y = chave(b);
    return (x < y ? -1 : x > y ? 1 : 0) * dir;
  });
}

function desenhar(novos = new Set()) {
  const termo = $("#busca").value.trim().toLocaleLowerCase("pt-BR");
  const visiveis = ordenar(sessoes.filter((s) => !termo || s.nome.toLocaleLowerCase("pt-BR").includes(termo)));

  let online = 0, enviaram = 0, sem = 0;
  for (const s of sessoes) {
    const c = situacao(s).chave;
    if (c === "online") online++;
    else if (c === "enviada") enviaram++;
    else sem++;
  }
  $("#t-entraram").textContent = sessoes.length;
  $("#t-online").textContent = online;
  $("#t-enviaram").textContent = enviaram;
  $("#t-sem").textContent = sem;
  const gab = gabaritoValido();
  const enviadas = sessoes.filter((s) => s.status === "enviada");
  $("#t-media").textContent = gab && enviadas.length
    ? (enviadas.reduce((t, s) => t + acertos(s, gab), 0) / enviadas.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 })
    : "-";
  $("#vazio").hidden = visiveis.length > 0;
  $("#vazio").textContent = sessoes.length ? "Nenhum estudante com esse nome." : "Ninguém entrou ainda. Esta lista atualiza sozinha.";

  const corpo = $("#corpo");
  corpo.textContent = "";
  for (const s of visiveis) {
    const tr = document.createElement("tr");
    tr.tabIndex = 0;
    if (novos.has(s.uid)) tr.className = "nova";
    const sit = situacao(s);
    const r = respondidas(s);
    const cel = (txt, cls) => {
      const td = document.createElement("td");
      td.textContent = txt;
      if (cls) td.className = cls;
      return td;
    };
    const tdSit = document.createElement("td");
    const sp = document.createElement("span");
    sp.className = "sit " + sit.chave;
    sp.textContent = sit.texto;
    tdSit.append(sp);
    tr.append(
      cel(s.nome),
      tdSit,
      cel(fmtHora(s.entrada)),
      cel(s.status === "enviada" ? `enviou às ${fmtHora(s.finalizadoEm)}` : relativo(s.ultimaAtividade)),
      cel(`${r.n}/12${r.redacao ? " + redação" : ""}`, "num"),
      cel(gab ? `${acertos(s, gab)}/12` : "-", "num"),
      cel(String(s.saidas), "num"),
      cel(String(s.bloqueios), "num")
    );
    const abrir = () => abrirDetalhe(s.uid);
    tr.addEventListener("click", abrir);
    tr.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        abrir();
      }
    });
    corpo.append(tr);
  }
}

/* ---------- detalhe ---------- */

function preencherDetalhe(s) {
  const gab = gabaritoValido();
  const ac = acertos(s, gab);
  $("#det-titulo").textContent = s.nome;
  $("#det-meta").textContent =
    `${situacao(s).texto}. Entrou em ${fmtDataHora(s.entrada)}${s.finalizadoEm ? ". Enviou em " + fmtDataHora(s.finalizadoEm) : ""}.` +
    (gab ? ` Acertos: ${ac} de 12.` : " Digite o gabarito na tela principal para ver a correção.");
  const g = $("#det-grade");
  g.textContent = "";
  QUESTOES.forEach((q, i) => {
    const d = document.createElement("div");
    const resp = s.respostas[q.n] || "";
    d.innerHTML = "<small></small><b></b>";
    d.querySelector("small").textContent = pad(q.n);
    d.querySelector("b").textContent = resp;
    if (gab) {
      if (!resp) d.className = "branco";
      else if (resp === gab[i]) d.className = "certa";
      else {
        d.className = "errada";
        const em = document.createElement("em");
        em.textContent = "gab. " + gab[i];
        d.append(em);
      }
    }
    g.append(d);
  });
  $("#det-rascunho").textContent = s.rascunho || "(em branco)";
  $("#det-final").textContent = s.redacaoFinal || "(em branco)";
  const ev = $("#det-eventos");
  ev.textContent = "";
  const lista = [...s.eventos].sort();
  if (!lista.length) {
    const li = document.createElement("li");
    li.textContent = "Nenhuma ocorrência.";
    ev.append(li);
  }
  for (const e of lista) {
    const li = document.createElement("li");
    li.textContent = e;
    ev.append(li);
  }
}

function abrirDetalhe(uid) {
  const s = sessoes.find((x) => x.uid === uid);
  if (!s) return;
  detalheUid = uid;
  preencherDetalhe(s);
  const rem = $("#det-remover");
  rem.textContent = "Remover registro";
  rem.dataset.confirma = "";
  $("#dlg-det").showModal();
}

/* ---------- Excel ---------- */

function carregarScript(src) {
  return new Promise((ok, falha) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => { s.remove(); falha(new Error(src)); };
    document.head.appendChild(s);
  });
}

async function garantirExcelJS() {
  if (window.ExcelJS) return true;
  const origens = [
    "exceljs.min.js",
    "vendor/exceljs.min.js",
    "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js",
    "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js",
  ];
  for (const o of origens) {
    try { await carregarScript(o); if (window.ExcelJS) return true; } catch (_) {}
  }
  return false;
}

function atualizarEstadoGabarito() {
  const el = $("#gab-estado");
  if (!el) return;
  const n = $("#gabarito").value.length;
  el.textContent = n === 0 ? "" : n === 12 ? "Gabarito ativo: correção ligada." : `Faltam ${12 - n} letras para ligar a correção.`;
}

async function baixarExcel() {
  try {
    await gerarExcel();
  } catch (e) {
    console.error(e);
    alert("Não foi possível gerar o Excel. Mensagem do navegador: " + (e && e.message ? e.message : e));
  }
}

async function gerarExcel() {
  if (!(await garantirExcelJS())) {
    alert("Não consegui carregar o gerador de Excel. Confira se o arquivo exceljs.min.js está no GitHub e tente de novo.");
    return;
  }
  const gab = gabaritoValido();
  const lista = [...sessoes].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const wb = new ExcelJS.Workbook();
  wb.creator = "Prova Cultura e Cidadania";
  wb.created = new Date();

  const cabecalho = (ws) => {
    const r = ws.getRow(1);
    r.font = { bold: true, color: { argb: "FFFFFFFF" } };
    r.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF151D2B" } };
    r.alignment = { vertical: "middle", wrapText: true };
    r.height = 30;
    ws.views = [{ state: "frozen", xSplit: 1, ySplit: 1 }];
  };

  // 1. Respostas
  const ws = wb.addWorksheet("Respostas");
  const cols = [
    { header: "Estudante", key: "nome", width: 38 },
    { header: "Situação", key: "sit", width: 12 },
    { header: "Entrou em", key: "entrada", width: 20 },
    { header: "Enviou em", key: "fim", width: 20 },
    { header: "Tempo (min)", key: "tempo", width: 12 },
    { header: "Saídas da aba", key: "saidas", width: 14 },
    { header: "Cópia/cola bloqueada", key: "bloq", width: 16 },
    ...QUESTOES.map((q) => ({ header: pad(q.n), key: "q" + q.n, width: 5 })),
    { header: "Redação (palavras)", key: "red", width: 14 },
  ];
  if (gab) cols.push({ header: "Acertos (de 12)", key: "acertos", width: 14 });
  ws.columns = cols;
  for (const s of lista) {
    const linha = {
      nome: s.nome,
      sit: situacao(s).texto,
      entrada: fmtDataHora(s.entrada),
      fim: fmtDataHora(s.finalizadoEm),
      tempo: s.finalizadoEm && s.entrada ? Math.round((s.finalizadoEm - s.entrada) / 60000) : "",
      saidas: s.saidas,
      bloq: s.bloqueios,
      red: palavras(s.redacaoFinal),
    };
    let acertos = 0;
    QUESTOES.forEach((q, i) => {
      linha["q" + q.n] = s.respostas[q.n] || "";
      if (gab && s.respostas[q.n] === gab[i]) acertos++;
    });
    if (gab) linha.acertos = acertos;
    const row = ws.addRow(linha);
    if (gab) {
      QUESTOES.forEach((q, i) => {
        const cel = row.getCell("q" + q.n);
        const v = s.respostas[q.n];
        cel.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: !v ? "FFEEEEEE" : v === gab[i] ? "FFC9EBD6" : "FFF6CFC8" },
        };
      });
    }
    row.getCell("q1").alignment = { horizontal: "center" };
    QUESTOES.forEach((q) => (row.getCell("q" + q.n).alignment = { horizontal: "center" }));
  }
  cabecalho(ws);
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  if (gab) {
    const r = ws.addRow({});
    const g = ws.addRow({ nome: "Gabarito usado" });
    QUESTOES.forEach((q, i) => (g.getCell("q" + q.n).value = gab[i]));
    g.font = { italic: true };
    QUESTOES.forEach((q) => (g.getCell("q" + q.n).alignment = { horizontal: "center" }));
  }

  // 2. Redações
  const wr = wb.addWorksheet("Redações");
  wr.columns = [
    { header: "Estudante", key: "nome", width: 30 },
    { header: "Versão final", key: "final", width: 80 },
    { header: "Rascunho", key: "rasc", width: 80 },
  ];
  for (const s of lista) {
    const row = wr.addRow({ nome: s.nome, final: s.redacaoFinal, rasc: s.rascunho });
    row.alignment = { vertical: "top", wrapText: true };
  }
  cabecalho(wr);

  // 3. Ocorrências
  const wo = wb.addWorksheet("Ocorrências");
  wo.columns = [
    { header: "Estudante", key: "nome", width: 38 },
    { header: "Ocorrência", key: "ev", width: 80 },
  ];
  for (const s of lista) for (const e of [...s.eventos].sort()) wo.addRow({ nome: s.nome, ev: e });
  cabecalho(wo);

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const d = new Date();
  const nome = `Cultura_e_Cidadania_Avaliacao_Final_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}.xlsx`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}

/* ---------- abrir e encerrar ---------- */

function desenharAbertura() {
  const est = $("#ab-estado");
  const btn = $("#btn-abertura");
  clearTimeout(timerConfirma);
  if (abertaAgora === null) {
    est.className = "sit sem-sinal";
    est.textContent = "Verificando…";
    btn.disabled = true;
    return;
  }
  btn.disabled = false;
  btn.dataset.confirma = "";
  if (abertaAgora) {
    est.className = "sit online";
    est.textContent = "Prova aberta";
    btn.textContent = "Encerrar prova";
    btn.className = "btn peq perigo";
    $("#ab-ajuda").textContent = "Quem tem o link consegue entrar e enviar. Ao encerrar, ninguém mais entra nem envia, e as respostas já salvas ficam registradas.";
  } else {
    est.className = "sit sem-sinal";
    est.textContent = "Prova fechada";
    btn.textContent = "Abrir prova";
    btn.className = "btn peq";
    $("#ab-ajuda").textContent = "Ninguém consegue entrar. Abra quando for começar. Baixe o Excel depois de encerrar.";
  }
}

async function alternarAbertura() {
  const btn = $("#btn-abertura");
  if (abertaAgora && !btn.dataset.confirma) {
    btn.dataset.confirma = "1";
    btn.textContent = "Confirmar encerramento";
    timerConfirma = setTimeout(desenharAbertura, 6000);
    return;
  }
  btn.disabled = true;
  try {
    await B.definirAbertura(!abertaAgora);
  } catch (e) {
    $("#ab-ajuda").textContent = "Não foi possível alterar. Confira se as regras do Firestore foram publicadas com a versão nova.";
    btn.disabled = false;
  }
}

/* ---------- fluxo ---------- */

async function comecarAssinatura() {
  if (cancelarAbertura) cancelarAbertura();
  abertaAgora = null;
  desenharAbertura();
  cancelarAbertura = await B.observarAbertura(
    (a) => {
      abertaAgora = a;
      desenharAbertura();
    },
    () => {
      $("#ab-estado").textContent = "Sem permissão";
    }
  );
  if (cancelar) cancelar();
  conhecidos = null;
  cancelar = await B.assinarSessoes(
    (lista) => {
      const novos = new Set();
      if (conhecidos) for (const s of lista) if (!conhecidos.has(s.uid)) novos.add(s.uid);
      conhecidos = new Set(lista.map((s) => s.uid));
      sessoes = lista;
      desenhar(novos);
      if ($("#dlg-det").open && detalheUid) {
        const ainda = lista.some((s) => s.uid === detalheUid);
        if (!ainda) $("#dlg-det").close();
      }
    },
    () => {
      const v = $("#vazio");
      v.hidden = false;
      v.textContent = "Sem permissão para ler os dados. Confira se o e-mail das regras (firestore.rules) é o mesmo que você usou para entrar.";
    }
  );
}

async function iniciar() {
  if (!B.configurado) return mostrar("tela-config");

  try { $("#gabarito").value = localStorage.getItem("gabarito-prova") || ""; } catch (_) {}
  atualizarEstadoGabarito();
  $("#gabarito").addEventListener("input", () => {
    $("#gabarito").value = $("#gabarito").value.toUpperCase().replace(/[^A-E]/g, "");
    try { localStorage.setItem("gabarito-prova", $("#gabarito").value); } catch (_) {}
    atualizarEstadoGabarito();
    desenhar();
    if ($("#dlg-det").open && detalheUid) {
      const s = sessoes.find((x) => x.uid === detalheUid);
      if (s) preencherDetalhe(s);
    }
  });
  $("#btn-abertura").addEventListener("click", alternarAbertura);
  $("#busca").addEventListener("input", () => desenhar());
  $("#btn-excel").addEventListener("click", () => baixarExcel());
  $("#btn-sair").addEventListener("click", () => B.professoraSair());
  document.querySelectorAll("th button[data-ord]").forEach((b) =>
    b.addEventListener("click", () => {
      const c = b.dataset.ord;
      ordem = { campo: c, dir: ordem.campo === c ? -ordem.dir : c === "nome" ? 1 : -1 };
      desenhar();
    })
  );
  $("#det-fechar").addEventListener("click", () => $("#dlg-det").close());
  $("#det-remover").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    if (!b.dataset.confirma) {
      b.dataset.confirma = "1";
      b.textContent = "Confirmar remoção";
      return;
    }
    await B.removerSessao(detalheUid);
    $("#dlg-det").close();
  });

  $("#form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const erro = $("#erro-login");
    erro.textContent = "";
    $("#btn-login").disabled = true;
    try {
      await B.professoraEntrar($("#email").value.trim(), $("#senha").value);
    } catch (err) {
      erro.textContent = "E-mail ou senha incorretos.";
    }
    $("#btn-login").disabled = false;
  });

  await B.professoraObservar((user) => {
    if (user) {
      mostrar("tela-painel");
      comecarAssinatura();
    } else {
      if (cancelar) cancelar();
      cancelar = null;
      if (cancelarAbertura) cancelarAbertura();
      cancelarAbertura = null;
      mostrar("tela-login");
    }
  });

  setInterval(() => {
    if (!$("#tela-painel").hidden) desenhar();
  }, 5000);
}

iniciar();
