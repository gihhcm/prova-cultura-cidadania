// Camada de dados: tudo que fala com o Firebase fica aqui.
import { firebaseConfig, configurado } from "./firebase-config.js";

export { configurado };

const VERSAO = "10.14.1";
const BASE = `https://www.gstatic.com/firebasejs/${VERSAO}/`;

let fb = null;

async function init() {
  if (fb) return fb;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(BASE + "firebase-app.js"),
    import(BASE + "firebase-auth.js"),
    import(BASE + "firebase-firestore.js"),
  ]);
  const app = appMod.initializeApp(firebaseConfig);
  fb = { auth: authMod.getAuth(app), db: fsMod.getFirestore(app), A: authMod, F: fsMod };
  return fb;
}

function ms(v) {
  if (!v) return null;
  return typeof v.toMillis === "function" ? v.toMillis() : v;
}

function normalizar(uid, d) {
  return {
    uid,
    nome: d.nome || "",
    status: d.status || "em_andamento",
    entrada: ms(d.entrada),
    ultimaAtividade: ms(d.ultimaAtividade),
    finalizadoEm: ms(d.finalizadoEm),
    respostas: d.respostas || {},
    rascunho: d.rascunho || "",
    redacaoFinal: d.redacaoFinal || "",
    saidas: d.saidas || 0,
    bloqueios: d.bloqueios || 0,
    eventos: d.eventos || [],
  };
}

/* ---------- Estudante ---------- */

export async function alunoEntrar() {
  const { auth, db, A, F } = await init();
  await auth.authStateReady();
  if (auth.currentUser && !auth.currentUser.isAnonymous) await A.signOut(auth);
  if (!auth.currentUser) await A.signInAnonymously(auth);
  const uid = auth.currentUser.uid;
  let sessao = null;
  const snap = await F.getDoc(F.doc(db, "sessoes", uid));
  if (snap.exists()) sessao = normalizar(uid, snap.data({ serverTimestamps: "estimate" }));
  return { uid, sessao };
}

export async function criarSessao(uid, nome) {
  const { db, F } = await init();
  const ref = F.doc(db, "sessoes", uid);
  const existente = await F.getDoc(ref);
  if (existente.exists()) return normalizar(uid, existente.data({ serverTimestamps: "estimate" }));
  await F.setDoc(ref, {
    nome,
    status: "em_andamento",
    entrada: F.serverTimestamp(),
    ultimaAtividade: F.serverTimestamp(),
    finalizadoEm: null,
    respostas: {},
    rascunho: "",
    redacaoFinal: "",
    saidas: 0,
    bloqueios: 0,
    eventos: [],
  });
  return null;
}

export async function salvar(uid, { respostas, rascunho, redacaoFinal }) {
  const { db, F } = await init();
  await F.updateDoc(F.doc(db, "sessoes", uid), {
    respostas,
    rascunho,
    redacaoFinal,
    ultimaAtividade: F.serverTimestamp(),
  });
}

export async function registrar(uid, { saidas = 0, bloqueios = 0, eventos = [] }) {
  const { db, F } = await init();
  const dados = { ultimaAtividade: F.serverTimestamp() };
  if (saidas) dados.saidas = F.increment(saidas);
  if (bloqueios) dados.bloqueios = F.increment(bloqueios);
  if (eventos.length) dados.eventos = F.arrayUnion(...eventos);
  await F.updateDoc(F.doc(db, "sessoes", uid), dados);
}

export async function enviar(uid, { respostas, rascunho, redacaoFinal }) {
  const { db, F } = await init();
  await F.updateDoc(F.doc(db, "sessoes", uid), {
    respostas,
    rascunho,
    redacaoFinal,
    status: "enviada",
    finalizadoEm: F.serverTimestamp(),
    ultimaAtividade: F.serverTimestamp(),
  });
}

/* ---------- Abertura da prova ---------- */

export async function observarAbertura(onMudou, onErro) {
  const { db, F } = await init();
  return F.onSnapshot(
    F.doc(db, "config", "prova"),
    (snap) => onMudou(snap.exists() && snap.data().aberta === true),
    onErro
  );
}

export async function definirAbertura(aberta) {
  const { db, F } = await init();
  await F.setDoc(F.doc(db, "config", "prova"), { aberta: !!aberta, atualizadoEm: F.serverTimestamp() });
}

/* ---------- Professora ---------- */

export async function professoraObservar(cb) {
  const { auth, A } = await init();
  return A.onAuthStateChanged(auth, (u) => cb(u && !u.isAnonymous ? u : null));
}

export async function professoraEntrar(email, senha) {
  const { auth, A } = await init();
  await A.signInWithEmailAndPassword(auth, email, senha);
}

export async function professoraSair() {
  const { auth, A } = await init();
  await A.signOut(auth);
}

export async function assinarSessoes(onDados, onErro) {
  const { db, F } = await init();
  return F.onSnapshot(
    F.collection(db, "sessoes"),
    (snap) => onDados(snap.docs.map((d) => normalizar(d.id, d.data({ serverTimestamps: "estimate" })))),
    onErro
  );
}

export async function removerSessao(uid) {
  const { db, F } = await init();
  await F.deleteDoc(F.doc(db, "sessoes", uid));
}
