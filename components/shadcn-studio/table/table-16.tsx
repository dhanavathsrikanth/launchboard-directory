'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { Download, ExternalLink, Eye, MoreHorizontal, Pencil, X } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { StatusBadge } from '@/components/admin/AdminUI';
import { adminDate, waitingTime } from '@/lib/admin-view';
import { csvCell } from '@/lib/workspace-view';

export type ProductTableItem = {
  id: string;
  name: string;
  tagline: string;
  logo_url: string | null;
  maker_name: string | null;
  website: string;
  status: string;
  updated_at: string;
};

/** Adapted from the supplied shadcn Studio table-16 reference for real submissions. */
export function ProductTable({ items }: { items: ProductTableItem[] }) {
  const id = useId();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const selectedItems = items.filter(item => selected.has(item.id));
  const allSelected = items.length > 0 && selectedItems.length === items.length;

  function selectItem(itemId: string, checked: boolean) {
    setSelected(previous => {
      const next = new Set(previous);
      if (checked) next.add(itemId); else next.delete(itemId);
      return next;
    });
  }

  function exportSelected() {
    if (!selectedItems.length) return;
    const rows = [
      ['Product', 'Tagline', 'Maker', 'Status', 'Website', 'Last updated'],
      ...selectedItems.map(item => [item.name, item.tagline, item.maker_name ?? '', item.status, item.website, item.updated_at]),
    ];
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'launchboard-selected-products.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`Exported ${selectedItems.length} ${selectedItems.length === 1 ? 'product' : 'products'}`);
  }

  async function copyWebsite(website: string) {
    try { await navigator.clipboard.writeText(website); toast.success('Website link copied'); }
    catch { toast.error('Could not copy the link. Open the product to copy its website address.'); }
  }

  return <div className="w-full">
    <div className="admin-product-table [&>div]:rounded-sm">
      <Table aria-label="Product submissions">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-12 pl-5">
              <Checkbox id={`${id}-all`} checked={allSelected ? true : selectedItems.length ? 'indeterminate' : false} onCheckedChange={checked => setSelected(checked === true ? new Set(items.map(item => item.id)) : new Set())} aria-label="Select all products on this page" />
            </TableHead>
            <TableHead>Product</TableHead>
            <TableHead>Maker</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Last updated</TableHead>
            <TableHead className="w-0 pr-5 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map(item => <TableRow key={item.id} data-state={selected.has(item.id) ? 'selected' : undefined} className="has-data-[state=checked]:bg-muted/50">
            <TableCell className="pl-5">
              <Checkbox id={`${id}-${item.id}`} checked={selected.has(item.id)} onCheckedChange={checked => selectItem(item.id, checked === true)} aria-label={`Select ${item.name}`} />
            </TableCell>
            <TableCell className="min-w-64 max-w-96">
              <Link href={`/admin/products/${item.id}`} className="group flex items-center gap-3 rounded-sm outline-offset-4">
                <Avatar className="size-10 overflow-hidden rounded-sm border bg-white after:rounded-[inherit]">
                  <AvatarImage src={item.logo_url ?? undefined} alt="" className="rounded-none object-contain p-1" />
                  <AvatarFallback className="rounded-none bg-slate-50 text-xs font-medium">{item.name.split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-foreground group-hover:underline">{item.name}</div>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.tagline || 'No tagline provided'}</span>
                </div>
              </Link>
            </TableCell>
            <TableCell className="max-w-44 truncate text-sm text-muted-foreground">{item.maker_name || 'Unknown maker'}</TableCell>
            <TableCell><StatusBadge status={item.status} /></TableCell>
            <TableCell className="text-sm text-muted-foreground">
              <time dateTime={new Date(item.updated_at).toISOString()}>{adminDate(item.updated_at)}</time>
              {item.status === 'pending' && <span className="mt-0.5 block text-xs text-amber-700">{waitingTime(item.updated_at)}</span>}
            </TableCell>
            <TableCell className="pr-4">
              <div className="flex items-center justify-end gap-1">
                <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" asChild><Link href={`/admin/products/${item.id}`} aria-label={`${item.status === 'pending' ? 'Review' : 'View'} ${item.name}`}>{item.status === 'pending' ? <Pencil /> : <Eye />}</Link></Button></TooltipTrigger><TooltipContent>{item.status === 'pending' ? 'Review submission' : 'View submission'}</TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" asChild><a href={item.website} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${item.name} website`}><ExternalLink /></a></Button></TooltipTrigger><TooltipContent>Visit website</TooltipContent></Tooltip>
                <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" aria-label={`More actions for ${item.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem asChild><Link href={`/admin/products/${item.id}`}>Open submission</Link></DropdownMenuItem><DropdownMenuItem onSelect={() => void copyWebsite(item.website)}>Copy website link</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
              </div>
            </TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
    </div>
    {selectedItems.length > 0 && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-3" aria-live="polite">
      <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">{selectedItems.length}</span> of {items.length} products on this page selected</p>
      <div className="flex gap-2"><Button type="button" variant="ghost" size="sm" onClick={() => setSelected(new Set())}><X />Clear selection</Button><Button type="button" variant="outline" size="sm" onClick={exportSelected}><Download />Export selected</Button></div>
    </div>}
  </div>;
}

export default ProductTable;
