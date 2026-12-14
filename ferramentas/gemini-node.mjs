// Gemini para as ferramentas que rodam no PC do Victor (coleta de editais).
// Mesmos modelos, tentativas e formato do app (js/ia.js), mas pela API do
// Gemini com chave, porque o App Check só funciona no navegador.
//
// A chave NUNCA vai para o repositório nem para o chat. Fica em:
//   %USERPROFILE%\.sipc\gemini.json   ->   { "chave": "..." }
// (ou na variável de ambiente GEMINI_API_KEY). Só texto de edital público
// passa por aqui; nenhum dado de aluno.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { comTentativas, extrairJSON, orcamento } from '../js/nucleo/iautil.js';

export const MODELOS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']; // iguais a js/firebase.js
export const ARQUIVO_CHAVE = join(homedir(), '.sipc', 'gemini.json');
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';

export function lerChave({ env = process.env, ler = p => readFileSync(p, 'utf8') } = {}) {
  if (env.GEMINI_API_KEY) return env.GEMINI_API_KEY.trim();
  let chave = '';
  try { chave = String(JSON.parse(ler(ARQUIVO_CHAVE).replace(/^\uFEFF/, "")).chave || '').trim(); } catch {}
  if (!chave) throw new Error(`Falta a chave do Gemini. Crie no Google AI Studio e grave em ${ARQUIVO_CHAVE} como { "chave": "..." } (nunca no repositório).`);
  return chave;
}

// Devolve gerarJSON({ system, user, maxTokens, validar }), igual ao do app.
export function criarGemini({ chave = lerChave(), modelos = MODELOS, fetch = globalThis.fetch, dormir, pausaMs = 2000 } = {}) {
  let ultima = 0;
  const pausa = async () => { const falta = ultima + pausaMs - Date.now(); if (falta > 0) await new Promise(r => setTimeout(r, falta)); ultima = Date.now(); };
  return ({ system, user, maxTokens, validar = o => o }) => comTentativas({
    modelos, dormir,
    chamar: async modelo => {
      await pausa();
      const corpo = { contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { maxOutputTokens: orcamento(maxTokens), responseMimeType: 'application/json' } };
      if (system) corpo.systemInstruction = { parts: [{ text: system }] };
      const r = await fetch(API + modelo + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(120000),
      });
      if (!r.ok) {
        const e = new Error(`Gemini respondeu ${r.status}: ${(await r.text()).slice(0, 200)}`);
        if (r.status === 400 || r.status === 403) e.definitivo = true; // chave errada ou pedido inválido: não adianta repetir
        throw e;
      }
      const dados = await r.json();
      const txt = (dados.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      try {
        if (!txt.trim()) throw new Error('a IA devolveu uma resposta vazia');
        return validar(extrairJSON(txt));
      } catch (e) { if (!e.definitivo) e.respostaInvalida = true; throw e; }
    },
  });
}
