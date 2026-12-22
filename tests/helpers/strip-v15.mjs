/** Removes exactly the documented v15 and v16 additions, so historical suites still compare whole dossiers. */
export function stripV15(save) {
  const value = structuredClone(save);
  for (const key of ['ship', 'depots', 'journal', 'lastFailure', 'contracts']) delete value[key];
  for (const id of ['ilan', 'hela', 'kader', 'milo', 'jun']) delete value.crew[id];
  for (const id of ['tess', 'sami']) { delete value.crew[id].alive; delete value.crew[id].state; }
  delete value.authority.defected;
  return value;
}
