export function flattenTree<T extends { id?: number; children?: T[] }>(
  nodes: T[],
): T[] {
  const result: T[] = [];
  const walk = (items: T[]) => {
    for (const item of items) {
      result.push(item);
      if (item.children?.length) walk(item.children);
    }
  };
  walk(nodes);
  return result;
}

export function collectIds<T extends { id?: number; children?: T[] }>(
  nodes: T[],
): number[] {
  return flattenTree(nodes)
    .map(node => node.id)
    .filter((id): id is number => typeof id === 'number');
}
