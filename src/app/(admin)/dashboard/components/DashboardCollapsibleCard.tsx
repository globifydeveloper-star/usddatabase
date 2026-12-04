'use client';

import React, { ReactNode, useEffect, useId, useState } from 'react';
import { Button, Card, CardHeader, CardTitle, Collapse } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

type Props = {
  title: ReactNode;
  /** localStorage key so the open/closed state survives reloads */
  storageKey: string;
  /** extra header content shown left of the toggle (links, refresh buttons) */
  actions?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
};

const DashboardCollapsibleCard = ({ title, storageKey, actions, defaultOpen = true, children }: Props) => {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  const key = `dashboard-card:${storageKey}`;

  // Read the saved state after mount (localStorage is unavailable during SSR).
  useEffect(() => {
    const saved = window.localStorage.getItem(key);
    if (saved !== null) setOpen(saved === 'open');
  }, [key]);

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      window.localStorage.setItem(key, next ? 'open' : 'closed');
      return next;
    });
  };

  return (
    // Only stretch to the row height while open, so a collapsed card shrinks
    // to its header instead of matching an expanded neighbour.
    <Card className={open ? 'h-100' : 'mb-0'}>
      <CardHeader className={`d-flex align-items-center justify-content-between gap-2 ${open ? '' : 'border-bottom-0'}`}>
        <CardTitle as="h4" className="mb-0">
          {title}
        </CardTitle>
        <div className="d-flex align-items-center gap-3">
          {actions}
          <Button
            variant="link"
            size="sm"
            className="p-0 text-muted text-decoration-none"
            onClick={toggle}
            aria-expanded={open}
            aria-controls={bodyId}
            title={open ? 'Collapse' : 'Expand'}
          >
            <IconifyIcon icon={open ? 'ri:arrow-up-s-line' : 'ri:arrow-down-s-line'} className="fs-20" />
          </Button>
        </div>
      </CardHeader>
      <Collapse in={open}>
        <div id={bodyId}>{children}</div>
      </Collapse>
    </Card>
  );
};

export default DashboardCollapsibleCard;
