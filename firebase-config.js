// Cole aqui os dados do seu projeto Firebase (passo a passo no LEIA-ME.md).
// Estes valores NÃO são segredos: o Firebase foi feito para ficarem visíveis na página.
// A proteção real está nas regras do arquivo firestore.rules.
export const firebaseConfig = {
  apiKey: "COLE_AQUI",
  authDomain: "COLE_AQUI",
  projectId: "COLE_AQUI",
  appId: "COLE_AQUI",
};

export const configurado = !Object.values(firebaseConfig).some((v) => String(v).startsWith("COLE_"));
