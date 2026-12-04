'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Button, CardBody, Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import DashboardCollapsibleCard from './DashboardCollapsibleCard';
import { CardSkeleton, SessionTilesSkeleton } from './DashboardSkeletons';

type ActiveSession = {
  user_id: number;
  email: string;
  role: string;
  login_at: string;
  last_seen_at?: string;
  device: string | null;
  ip_address: string | null;
};

const roleBadgeColor: Record<string, string> = {
  superadmin: 'danger',
  editor: 'primary',
  viewer: 'info',
};

const REFRESH_MS = 15000;

const timeAgo = (iso?: string) => {
  if (!iso) return 'active now';
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'active now';
  if (minutes < 60) return `active ${minutes}m ago`;
  return `active ${Math.floor(minutes / 60)}h ago`;
};

// /api/auth/active-users is superadmin-only, so the card is too (same rule
// as the Topbar ActiveUsersPanel, which also has the force-logout action).
const ActiveSessionsCard = () => {
  const currentUser = useCurrentUser();
  const canView = currentUser?.role === 'superadmin';
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/active-users', { cache: 'no-store' });
      const result = res.ok ? await res.json() : null;
      if (result?.success) setSessions(result.users ?? []);
    } catch {
      // keep the last good list on a transient failure
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!canView) return;
    void fetchSessions();
    const interval = window.setInterval(fetchSessions, REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [canView, fetchSessions]);

  // undefined = still checking who the user is
  if (currentUser === undefined) {
    return (
      <CardSkeleton titleWidth={140}>
        <SessionTilesSkeleton />
      </CardSkeleton>
    );
  }
  if (!canView) return null;

  return (
    <DashboardCollapsibleCard
      storageKey="active-sessions"
      title={
        <span className="d-flex align-items-center gap-2">
          Active Sessions
          <span className="badge bg-success-subtle text-success fs-12">{sessions.length}</span>
        </span>
      }
      actions={
        <Button
          variant="link"
          size="sm"
          className="p-0 text-decoration-none"
          onClick={() => void fetchSessions()}
          disabled={loading}
          title="Refresh"
        >
          <IconifyIcon icon="ri:refresh-line" className={`fs-16 ${loading ? 'spin-icon' : ''}`} />
        </Button>
      }
    >
      <CardBody className="pt-0">
        {!loaded ? (
          <SessionTilesSkeleton />
        ) : sessions.length === 0 ? (
          <p className="text-muted mb-0">No active sessions right now.</p>
        ) : (
          <Row className="row-cols-1 row-cols-md-2 row-cols-xl-3 g-2">
            {sessions.map((s) => {
              const color = roleBadgeColor[s.role] || 'secondary';
              return (
                <Col key={`${s.user_id}-${s.login_at}`}>
                  <div className="d-flex align-items-center gap-2 border rounded p-2 h-100">
                    <div className="position-relative flex-shrink-0">
                      <div
                        className="d-flex align-items-center justify-content-center rounded-circle bg-light text-muted fw-semibold"
                        style={{ width: 36, height: 36, fontSize: 13 }}
                      >
                        {s.email.slice(0, 2).toUpperCase()}
                      </div>
                      <span
                        className="position-absolute bottom-0 end-0 bg-success border border-white rounded-circle"
                        style={{ width: 10, height: 10 }}
                        title="Online"
                      />
                    </div>
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex align-items-center gap-1">
                        <span className="fw-semibold text-truncate" title={s.email}>
                          {s.email}
                        </span>
                        {s.user_id === currentUser?.userId && <span className="text-muted fs-12">(you)</span>}
                      </div>
                      <div className="text-muted fs-12 text-truncate" title={s.device || undefined}>
                        <span className={`badge bg-${color}-subtle text-${color} me-2`}>
                          {s.role === 'editor' ? 'Admin' : s.role}
                        </span>
                        {timeAgo(s.last_seen_at || s.login_at)}
                        {s.ip_address ? ` • ${s.ip_address}` : ''}
                      </div>
                      <div className="text-muted fs-12">Logged in {new Date(s.login_at).toLocaleString()}</div>
                    </div>
                  </div>
                </Col>
              );
            })}
          </Row>
        )}
      </CardBody>
    </DashboardCollapsibleCard>
  );
};

export default ActiveSessionsCard;
