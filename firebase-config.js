export const firebaseConfig = {
  apiKey: "AIzaSyAbizysu0nG8fdkj_0LLmUUTPGBuBO8uYE",
  authDomain: "prova-cultura-cidadania.firebaseapp.com",
  projectId: "prova-cultura-cidadania",
  appId: "1:526519933230:web:53b9c7a870f228f70082bf",
};

export const configurado = !Object.values(firebaseConfig).some((v) => String(v).startsWith("COLE_"));
