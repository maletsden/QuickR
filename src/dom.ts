export function requireElement<T extends HTMLElement>(id: string): T
{
  const element = document.getElementById(id);
  if (element === null)
  {
    throw new Error(`QuickR: element #${id} is missing from index.html.`);
  }
  return element as T;
}
