/** Controlli sui file: errori facili da fare e difficili da vedere. */
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(path, 'utf8');
const scripts = globSync('js/**/*.js');
const styles = globSync('css/*.css');
const cached = [...read('sw.js').matchAll(/^ {2}'\.\/(.+)',$/gm)].map((match) => match[1]);

test('il service worker salva tutti i file, altrimenti senza rete l’app non parte', () => {
  const missing = [...scripts, ...styles].filter((path) => !cached.includes(path));
  assert.deepEqual(missing, []);
});

test('il service worker non elenca file che non esistono: l’installazione fallirebbe', () => {
  assert.deepEqual(
    cached.filter((path) => !existsSync(path)),
    [],
  );
});

test('il numero di versione mostrato è quello pubblicato', () => {
  const [, published] = read('sw.js').match(/const VERSION = (\d+);/);
  const [, shown] = read('js/config.js').match(/APP_VERSION = (\d+);/);
  assert.equal(shown, published);
});

test('ogni foglio di stile è collegato alla pagina', () => {
  const page = read('index.html');
  assert.deepEqual(
    styles.filter((path) => !page.includes(`href="${path}"`)),
    [],
  );
});

test('ogni classe degli stili è usata', () => {
  const code = [read('index.html'), ...scripts.map(read)].join('\n');
  const css = styles
    .map(read)
    .join('\n')
    .replace(/\/\*.*?\*\//gs, '')
    .replace(/\{[^{}]*\}/g, '');
  const classes = new Set([...css.matchAll(/\.([a-z][\w-]*)/g)].map((match) => match[1]));
  const unused = [...classes].filter((name) => !code.includes(name) && !/^level-\d$/.test(name));
  assert.deepEqual(unused, []);
});
