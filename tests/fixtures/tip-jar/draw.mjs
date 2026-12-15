/**
 * Draws the tip jar's screens with React itself, on the server, from the real
 * components and the real word files, for the checks in `tests/`.
 *
 * Importing this file sets three things up for the test file that imports it:
 *
 *  - `.tsx` and `.jsx` files are turned into plain JavaScript with the
 *    compiler Next itself builds the app with, as `tests/chart.test.mjs` does,
 *    and `@/` reads as the app's own folder.
 *  - The project's language is pinned by the test, never taken from
 *    `lib/i18n/language.json`: Tellop writes "tr" there for a person who reads
 *    Turkish, and `tests/i18n.test.mjs` rewrites that file for a moment while
 *    the other test files run beside it. `inLanguage` sets it; it is English
 *    otherwise.
 *  - `next/navigation` is found by its file, and a drawn form gets a stand-in
 *    for Next's router, which only exists inside a running app.
 *
 * Nothing here reaches the network: `draw` fails a check that asks the network
 * anything, or writes anything to the console, while a screen draws.
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

import { captureConsole, installFakeNetwork } from '../stellar/fake-network.mjs';

const require = createRequire(import.meta.url);
const root = new URL('../../../', import.meta.url);
const swc = require('next/dist/build/swc/index.js');
await swc.loadBindings();

/** The project's language as `lib/i18n/index.js` reads it, in the importing test file only. */
const PINNED_LANGUAGE = `data:text/javascript,${encodeURIComponent(
  `export { readWords } from ${JSON.stringify(new URL('lib/i18n/language.node.js', root).href)};
   export function readLanguage() { return JSON.stringify({ language: globalThis.tipJarTestLanguage ?? 'en' }); }`,
)}`;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '#project-language') return { url: PINNED_LANGUAGE, shortCircuit: true };
    if (specifier === 'next/navigation') return nextResolve(new URL('node_modules/next/navigation.js', root).href, context);
    // `@/` is the app's own folder; the kit's pieces are `.jsx`, its plain modules `.js`.
    if (specifier.startsWith('@/')) {
      for (const ending of ['.jsx', '.js', '/index.js']) {
        const candidate = new URL(`${specifier.slice(2)}${ending}`, root);
        if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    const typed = url.endsWith('.tsx');
    if (!typed && !url.endsWith('.jsx')) return nextLoad(url, context);
    const { code } = swc.transformSync(readFileSync(fileURLToPath(url), 'utf8'), {
      filename: fileURLToPath(url),
      jsc: {
        parser: typed ? { syntax: 'typescript', tsx: true } : { syntax: 'ecmascript', jsx: true },
        transform: { react: { runtime: 'automatic' } },
        target: 'es2022',
      },
      module: { type: 'es6' },
    });
    return { format: 'module', source: code, shortCircuit: true };
  },
});

const { createElement } = await import('react');
const { renderToString } = await import('react-dom/server');
const { AppRouterContext } = require('next/dist/shared/lib/app-router-context.shared-runtime.js');
const { MESSAGES } = await import('../../../lib/i18n/index.js');

/** The two languages every screen is proven in. */
export const LANGUAGES = Object.freeze(['en', 'tr']);

/** Runs `work` with the project's language pinned to `locale`. */
export async function inLanguage(locale, work) {
  globalThis.tipJarTestLanguage = locale;
  try {
    return await work();
  } finally {
    delete globalThis.tipJarTestLanguage;
  }
}

/** A router that goes nowhere: a drawn form only needs one to be there. */
const STAND_IN_ROUTER = Object.freeze({ refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} });

/** Draws `element` to HTML, with the network and the console watched: neither may be touched. */
export function draw(element) {
  const network = installFakeNetwork();
  const quiet = captureConsole();
  try {
    return renderToString(createElement(AppRouterContext.Provider, { value: STAND_IN_ROUTER }, element));
  } finally {
    quiet.restore();
    network.restore();
    assert.deepEqual(quiet.seen, [], 'something was written to the console');
    assert.deepEqual(network.requests, [], 'the network was asked something');
  }
}

/** HTML with its tags and entities taken out, for looking for words. */
export function text(html) {
  return html
    .replace(/<!--.*?-->/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Message keys that reached the page as they are, because no word was found for them. */
export function bareKeys(html) {
  const shown = text(html);
  return Object.keys(MESSAGES.en).filter((key) => shown.includes(key));
}

/** Every button and typing box on the page that is not the kit's own piece (a kit piece carries `data-slot`). */
export function plainControls(html) {
  return [...html.matchAll(/<(?:button|input|select|textarea)\b[^>]*>/g)].map((match) => match[0]).filter((tag) => !/data-slot=/.test(tag));
}

/** The opening tags of the page's buttons, each with whether it rests. */
export function buttons(html) {
  return [...html.matchAll(/<button\b([^>]*)>(.*?)<\/button>/gs)].map((match) => ({
    words: text(match[2]),
    rests: /\sdisabled=""/.test(match[1]),
  }));
}

/** The addresses the page links to. */
export function links(html) {
  return [...html.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((match) => match[1].replace(/&amp;/g, '&'));
}

/** What the typing boxes hold, in page order. */
export function typed(html) {
  return [...html.matchAll(/<input\b[^>]*>/g)].map((match) => /\svalue="([^"]*)"/.exec(match[0])?.[1] ?? '');
}

/** Checks that hold for every drawn screen: no bare message key, and only the kit's own controls. */
export function assertClean(html) {
  assert.deepEqual(bareKeys(html), [], 'a message key reached the page as it is');
  assert.deepEqual(plainControls(html), [], 'a control on the page is not the kit’s own piece');
}
