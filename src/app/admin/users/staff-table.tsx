'use client';

import { useState, useTransition } from 'react';
import { FormError } from '@/components/form-fields';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/lib/dates';
import { toggleUserStatus } from './actions';

interface Profile {
  id: string;
  full_name: string;
  role: 'admin' | 'cashier';
  is_active: boolean;
  created_at: string;
}

export function StaffTable({ staff, currentUserId }: { staff: Profile[]; currentUserId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <>
      {error && <div className="p-4"><FormError message={error} /></div>}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Access</TableHead>
            <TableHead>Added</TableHead>
            <TableHead><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {staff.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="font-medium">{s.full_name}{s.id === currentUserId && <span className="font-normal text-muted-foreground"> (you)</span>}</TableCell>
              <TableCell className="capitalize">{s.role}</TableCell>
              <TableCell><StatusBadge tone={s.is_active ? 'good' : 'neutral'}>{s.is_active ? 'Active' : 'Blocked'}</StatusBadge></TableCell>
              <TableCell className="text-muted-foreground">{formatDate(s.created_at)}</TableCell>
              <TableCell className="py-1.5 text-right">
                {s.id !== currentUserId && (
                  <Button variant="ghost" size="sm" disabled={isPending} aria-label={`${s.is_active ? 'Block' : 'Allow'} ${s.full_name}`}
                    onClick={() => startTransition(async () => setError((await toggleUserStatus(s.id, !s.is_active)).error))}>
                    {s.is_active ? 'Block' : 'Allow'}
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
