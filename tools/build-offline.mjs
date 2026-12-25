/** Tiny deterministic bundler for this project's named ES modules. No dependencies. */
import { readFileSync, appendFileSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from 'node:fs';
import { resolve, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataURL = file => `data:${({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extname(file)]};base64,${readFileSync(file).toString('base64')}`;
const emitted = new Set(), pictures = new Map();
let moduleCount = 0;
// Modules hold this tiny stand-in; the page swaps it for the real picture on demand.
const picture = file => {
  if (!pictures.has(file)) pictures.set(file, `asset-${pictures.size}`);
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E#${pictures.get(file)}`;
};
const resolver = `(() => {
if (typeof HTMLImageElement === 'undefined') return;
const real = url => { const id = /^data:image\\/svg\\+xml,.*#(asset-\\d+)$/.exec(url)?.[1]; return id ? document.getElementById(id).textContent : url; };
const native = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
Object.defineProperty(HTMLImageElement.prototype, 'src', { ...native, set(url) { native.set.call(this, real(String(url))); } });
document.addEventListener('load', ({ target }) => {
  const url = target instanceof HTMLImageElement && target.getAttribute('src'), found = url && real(url);
  if (found && found !== url) target.src = found;
}, true);
})();
`;
/** A name that a module does not hand over would be `undefined` in the offline file only: stop here instead. */
const provided = new Map(), known = (names, dependency, id) => { for (const name of names) if (!provided.get(dependency)?.includes(name.split(/\s+as\s+/)[0])) throw new Error(`${id} imports ${name} which ${dependency} does not export on its own line`); };
function bundle(file) {
  const id = relative(root, file).replaceAll('\\', '/');
  if (emitted.has(id)) return id;
  emitted.add(id);
  const exports = [];
  let source = readFileSync(file, 'utf8').replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm, (_, names, path) => {
    const dependency = bundle(resolve(dirname(file), path));
    const bindings = names.split(',').map(name => name.trim()).filter(Boolean);
    if (!bindings.every(name => /^[A-Za-z_$][\w$]*(?:\s+as\s+[A-Za-z_$][\w$]*)?$/.test(name))) throw new Error(`Unsupported import binding in ${id}`);
    known(bindings, dependency, id);
    return `const { ${bindings.map(name => name.replace(/\s+as\s+/, ': ')).join(', ')} } = __modules[${JSON.stringify(dependency)}];`;
  }).replace(/^export\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm, (_, names, path) => {
    const dependency = bundle(resolve(dirname(file), path));
    const bindings = names.split(',').map(name => name.trim()).filter(Boolean);
    if (!bindings.every(name => /^[A-Za-z_$][\w$]*$/.test(name))) throw new Error(`Unsupported re-export binding in ${id}`);
    known(bindings, dependency, id); exports.push(...bindings);
    return `const { ${bindings.join(', ')} } = __modules[${JSON.stringify(dependency)}];`;
  }).replace(/\bexport\s+(const|let|(?:async\s+)?function|class)\s+([\w$]+)/g, (_, kind, name) => { exports.push(name); return `${kind} ${name}`; });
  source = source.replace(/new URL\(['"]([^'"]+)['"],\s*import\.meta\.url\)\.href/g, (_, path) => JSON.stringify(picture(resolve(dirname(file), path))));
  if (/^\s*(?:import|export)\s/m.test(source) || /\bimport\.meta\b/.test(source)) throw new Error(`Unsupported module syntax in ${id}`);
  provided.set(id, exports);
  if (moduleCount++) write('\n');
  write(`__modules[${JSON.stringify(id)}] = (() => {\n${source}\nreturn {${exports.join(',')}};\n})();`.replace(/<\/script/gi, '<\\/script'));
  return id;
}
let css = ['src/ui.css', 'src/style.css'].map(path => readFileSync(resolve(root, path), 'utf8')).join('\n').replace(/@import[^;]+;/g, '');
css = css.replace(/url\(['"]?([^)'"\s]+)['"]?\)/g, (_, path) => `url('${dataURL(resolve(root, 'src', path))}')`);
const entry = '<script type="module" src="src/main.mjs"></script>';
const html = readFileSync(resolve(root, 'index.html'), 'utf8')
  .replace('<link rel="stylesheet" href="src/style.css">', () => `<style>\n${css}\n</style>`);
const parts = html.split(entry);
if (parts.length !== 2) throw new Error('Expected one standalone script entry point.');
const emblem = dataURL(resolve(root, 'assets/emblem.svg'));
const output = resolve(root, 'dist/Ordre_de_Cendre.html');
mkdirSync(dirname(output), { recursive: true });
const temporaryDirectory = mkdtempSync(resolve(dirname(output), '.standalone-'));
const temporaryFile = resolve(temporaryDirectory, 'Ordre_de_Cendre.html');

// The code is small once the pictures are out of it. Each picture gets its own
// element, written one at a time: no script, string or buffer holds them all.
const code = [];
function write(chunk) {
  code.push(chunk.replaceAll('assets/emblem.svg', emblem));
}
try {
  bundle(resolve(root, 'src/main.mjs'));
  appendFileSync(temporaryFile, parts[0].replaceAll('assets/emblem.svg', emblem));
  for (const [file, id] of pictures)
    appendFileSync(temporaryFile, `<script type="text/plain" id="${id}" data-file="${relative(root, file).replaceAll('\\', '/')}">${dataURL(file)}</script>\n`);
  appendFileSync(temporaryFile, `<script>\n${resolver}(() => { const __modules = Object.create(null);\n${code.join('')}\n})();\n</script>`);
  appendFileSync(temporaryFile, parts[1].replaceAll('assets/emblem.svg', emblem));
  renameSync(temporaryFile, output);
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
console.log(`Offline game built: ${relative(root, output)} (${(statSync(output).size / 1048576).toFixed(2)} MiB), ${moduleCount} modules, ${pictures.size} pictures, no remote dependencies.`);
