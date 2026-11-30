import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urlPermitida, robotsPermite, origemPermitida, tipoAceito } from '../worker/src/regras.js';

test('só sites públicos e bancas', () => {
  assert.ok(urlPermitida('https://www.tjrj.jus.br/servidor/remuneracao'));
  assert.ok(urlPermitida('https://italva.rj.gov.br/concursos'));
  assert.ok(urlPermitida('https://conhecimento.fgv.br/concursos/x'));
  assert.ok(urlPermitida('http://www.camara.leg.br/'));
  assert.equal(urlPermitida('https://www.google.com/search?q=x'), null);
  assert.equal(urlPermitida('https://evil.com/?a=.gov.br'), null);
  assert.equal(urlPermitida('https://gov.br.evil.com/'), null);
  assert.equal(urlPermitida('https://10.0.0.1/'), null);
  assert.equal(urlPermitida('ftp://x.gov.br/'), null);
  assert.equal(urlPermitida('https://user:pw@x.gov.br/'), null);
  assert.equal(urlPermitida('https://x.gov.br:8080/'), null);
  assert.equal(urlPermitida('lixo'), null);
});

test('origens: só o site do SIPC e o localhost', () => {
  assert.ok(origemPermitida('https://victorvcs.github.io'));
  assert.ok(origemPermitida('http://localhost:5502'));
  assert.ok(!origemPermitida('https://outro.site'));
  assert.ok(!origemPermitida(null));
});

test('robots.txt: Disallow, Allow mais específico e grupo próprio', () => {
  const r = 'User-agent: *\nDisallow: /admin\nDisallow: /docs/\nAllow: /docs/publicos\n';
  assert.ok(robotsPermite(r, '/concursos'));
  assert.ok(!robotsPermite(r, '/admin/x'));
  assert.ok(!robotsPermite(r, '/docs/interno.pdf'));
  assert.ok(robotsPermite(r, '/docs/publicos/tabela.pdf'));
  assert.ok(robotsPermite('User-agent: *\nDisallow:\n', '/tudo'));
  assert.ok(!robotsPermite('User-agent: *\nDisallow: /\n', '/x'));
  assert.ok(robotsPermite('User-agent: sipc-panorama\nAllow: /\n\nUser-agent: *\nDisallow: /\n', '/x'));
  assert.ok(robotsPermite('', '/x'));
});

test('tipos aceitos', () => {
  assert.equal(tipoAceito('text/html; charset=iso-8859-1'), 'html');
  assert.equal(tipoAceito('application/pdf'), 'pdf');
  assert.equal(tipoAceito('image/png'), null);
});

test('mapa do site (xml) é aceito', () => {
  assert.equal(tipoAceito('application/xml'), 'xml');
  assert.equal(tipoAceito('text/xml; charset=utf-8'), 'xml');
});
