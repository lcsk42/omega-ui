import { Checkbox } from '@/components/ui/checkbox';

export interface CheckTreeNode {
  id: number;
  label: string;
  description?: string;
  children?: CheckTreeNode[];
}

interface CheckboxTreeListProps {
  nodes: CheckTreeNode[];
  selected: number[];
  onChange: (selected: number[]) => void;
  disabled?: boolean;
  emptyText?: string;
}

function TreeNodeRow({
  node,
  depth,
  selected,
  onToggle,
  disabled,
}: {
  node: CheckTreeNode;
  depth: number;
  selected: Set<number>;
  onToggle: (id: number, checked: boolean) => void;
  disabled?: boolean;
}) {
  const checked = selected.has(node.id);
  return (
    <div>
      <div
        className="flex items-center gap-2 rounded-md py-1 pr-2 hover:bg-muted/50"
        style={{ paddingLeft: depth * 18 + 4 }}
      >
        <Checkbox
          checked={checked}
          disabled={disabled}
          onCheckedChange={next => onToggle(node.id, next)}
        />
        <button
          type="button"
          disabled={disabled}
          className="flex flex-1 items-center gap-2 text-left text-sm disabled:cursor-not-allowed"
          onClick={() => onToggle(node.id, !checked)}
        >
          <span>{node.label}</span>
          {node.description && (
            <span className="text-xs text-muted-foreground">
              {node.description}
            </span>
          )}
        </button>
      </div>
      {node.children?.map(child => (
        <TreeNodeRow
          key={child.id}
          node={child}
          depth={depth + 1}
          selected={selected}
          onToggle={onToggle}
          disabled={disabled}
        />
      ))}
    </div>
  );
}

export function CheckboxTreeList({
  nodes,
  selected,
  onChange,
  disabled,
  emptyText = '暂无数据',
}: CheckboxTreeListProps) {
  const selectedSet = new Set(selected);
  const toggle = (id: number, checked: boolean) => {
    const next = new Set(selectedSet);
    if (checked) next.add(id);
    else next.delete(id);
    onChange([...next]);
  };

  if (nodes.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="max-h-72 overflow-y-auto rounded-lg border p-1">
      {nodes.map(node => (
        <TreeNodeRow
          key={node.id}
          node={node}
          depth={0}
          selected={selectedSet}
          onToggle={toggle}
          disabled={disabled}
        />
      ))}
    </div>
  );
}
