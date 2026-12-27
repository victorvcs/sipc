// Um único app Firebase para tudo: login, banco, App Check e IA.
// (Antes a IA rodava num segundo app separado, sem o login do aluno.)
// A firebaseConfig e o ID da chave do reCAPTCHA são públicos por design:
// quem protege os dados são as Regras do Firestore; quem protege a cota de IA
// é o App Check.
const V = 'https://www.gstatic.com/firebasejs/12.17.1/';
// Em paralelo: em sequência eram 4 idas e voltas a mais antes da primeira tela.
// A IA (firebase-ai) só é baixada quando alguém gera conteúdo (ver obterIA).
const [{ initializeApp }, A, F, { initializeAppCheck, ReCaptchaEnterpriseProvider }] = await Promise.all([
  import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js'), import(V + 'firebase-app-check.js'),
]);

export const firebaseConfig = {
  apiKey: 'AIzaSyBQzTX6AcgO16X5rlc8WJ0DACleECXSfrA',
  authDomain: 'sipc-estudos.firebaseapp.com',
  projectId: 'sipc-estudos',
  storageBucket: 'sipc-estudos.firebasestorage.app',
  messagingSenderId: '838344160832',
  appId: '1:838344160832:web:a78e3010975726391651a5',
};
export const RECAPTCHA_SITE_KEY = '6LdLwPUtAAAAAFuNqGyZsEV2KaRmNOoaZZj1b_wH';
// Flash-Lite: no plano gratuito o Flash barrava em 5 chamadas e levava 40 s; o
// Flash-Lite aguentou 10 seguidas e responde em 9 s (medido em 31/10/2026). O
// segundo é a reserva: tem cota própria.
export const IA_MODELOS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
export const ADMIN_EMAIL = 'victorvcs@gmail.com';
// Chave da API do YouTube (busca de vídeos por tópico). Pública por design,
// como a firebaseConfig: fica restrita no Google Cloud ao domínio do SIPC e só
// à YouTube Data API. Vazia = o app mostra o link de busca no lugar do player.
export const YOUTUBE_KEY = 'AIzaSyBdzpJ9STXt8uaSBUKaQBiiDJvkl4hSMWk'; // "SIPC YouTube (navegador)": só victorvcs.github.io e localhost:5500

export const app = initializeApp(firebaseConfig);

// Em localhost o reCAPTCHA não vale (a chave só aceita o domínio publicado):
// usa um token de depuração, cadastrado uma vez no console do App Check.
const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
export let debugToken = null;
if (local) {
  try { debugToken = localStorage.getItem('sipc::appcheck-debug'); } catch (e) {}
  if (!debugToken) { debugToken = crypto.randomUUID(); try { localStorage.setItem('sipc::appcheck-debug', debugToken); } catch (e) {} }
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
}
initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true });

// Sessão no localStorage, com o IndexedDB só de reserva. O Firebase Auth 12.x
// tranca o IndexedDB quando a página fica "escondida", e no navegador em tela
// cheia (Mac) a janela do Google esconde o SIPC: o login voltava com
// "Database is closing/hidden". Quem já tinha sessão no IndexedDB é migrado.
export const auth = A.initializeAuth(app, {
  persistence: [A.browserLocalPersistence, A.indexedDBLocalPersistence],
  popupRedirectResolver: A.browserPopupRedirectResolver,
});
export const db = F.getFirestore(app);

// Token normal do App Check (vale ~1 h e o SDK renova sozinho). Até a v1.20 a IA
// usava tokens de uso único: cada chamada fazia uma verificação nova do
// reCAPTCHA, e um único 403 travava a IA da página por 24 h (v1.20.1, decisão
// do Victor em 26/12/2026). Perde-se a proteção contra repetição de um token copiado.
let iaPronta = null;
export const obterIA = () => iaPronta ??= import(V + 'firebase-ai.js').then(({ getAI, getGenerativeModel, GoogleAIBackend }) =>
  ({ ia: getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: false }), getGenerativeModel }));

export const {
  onAuthStateChanged, signInWithPopup, signInWithRedirect, GoogleAuthProvider, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, sendPasswordResetEmail, updatePassword, reauthenticateWithCredential,
  EmailAuthProvider, updateProfile, signOut,
} = A;
export const { doc, getDoc, setDoc, deleteDoc, collection, getDocs, addDoc, query, orderBy, limit, serverTimestamp, where } = F;
