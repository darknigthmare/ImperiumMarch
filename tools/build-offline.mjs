/** Tiny deterministic bundler for this project's named ES modules. No dependencies. */
import { readFileSync, appendFileSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from 'node:fs';
import { resolve, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataURL = file => `data:${({ '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extname(file)]};base64,${readFileSync(file).toString('base64')}`;
const emitted = new Set();
let moduleCount = 0;
function bundle(file) {
  const id = relative(root, file).replaceAll('\\', '/');
  if (emitted.has(id)) return id;
  emitted.add(id);
  const exports = [];
  let source = readFileSync(file, 'utf8').replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm, (_, names, path) => {
    const dependency = bundle(resolve(dirname(file), path));
    const bindings = names.split(',').map(name => name.trim()).filter(Boolean);
    if (!bindings.every(name => /^[A-Za-z_$][\w$]*(?:\s+as\s+[A-Za-z_$][\w$]*)?$/.test(name))) throw new Error(`Unsupported import binding in ${id}`);
    return `const { ${bindings.map(name => name.replace(/\s+as\s+/, ': ')).join(', ')} } = __modules[${JSON.stringify(dependency)}];`;
  }).replace(/^export\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm, (_, names, path) => {
    const dependency = bundle(resolve(dirname(file), path));
    const bindings = names.split(',').map(name => name.trim()).filter(Boolean);
    if (!bindings.every(name => /^[A-Za-z_$][\w$]*$/.test(name))) throw new Error(`Unsupported re-export binding in ${id}`);
    exports.push(...bindings);
    return `const { ${bindings.join(', ')} } = __modules[${JSON.stringify(dependency)}];`;
  }).replace(/\bexport\s+(const|let|(?:async\s+)?function|class)\s+([\w$]+)/g, (_, kind, name) => { exports.push(name); return `${kind} ${name}`; });
  source = source.replace(/new URL\(['"]([^'"]+)['"],\s*import\.meta\.url\)\.href/g, (_, path) => JSON.stringify(dataURL(resolve(dirname(file), path))));
  if (/^\s*(?:import|export)\s/m.test(source) || /\bimport\.meta\b/.test(source)) throw new Error(`Unsupported module syntax in ${id}`);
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

// Write modules as soon as their dependencies are resolved. Keeping every
// embedded atlas in a single UTF-16 string duplicates the entire game in RAM.
function write(chunk) {
  appendFileSync(temporaryFile, chunk.replaceAll('assets/emblem.svg', emblem));
}
try {
  write(parts[0] + '<script>\n(() => { const __modules = Object.create(null);\n');
  bundle(resolve(root, 'src/main.mjs'));
  write('\n})();\n</script>' + parts[1]);
  renameSync(temporaryFile, output);
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
console.log(`Offline game built: ${relative(root, output)} (${(statSync(output).size / 1048576).toFixed(2)} MiB), ${moduleCount} modules, no remote dependencies.`);
