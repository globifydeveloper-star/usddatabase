import React from 'react';
import { Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';

// Loading placeholders for the dashboard, built on Bootstrap's
// `placeholder-glow` so they pick up the theme colours. Server-safe (no
// hooks) so they can be used from loading.tsx as well as client cards.

/** Rows matching RecentAuditLogs / RecentLoginHistory: two text lines left, timestamp right. */
export const ListRowsSkeleton = ({ rows = 6 }: { rows?: number }) => (
  <div className="placeholder-glow" aria-hidden="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="d-flex align-items-center justify-content-between gap-3 py-2">
        <div className="flex-grow-1">
          <span className="placeholder rounded d-block mb-1" style={{ width: `${55 + ((i * 13) % 30)}%`, height: 14 }} />
          <span className="placeholder placeholder-xs rounded d-block" style={{ width: `${30 + ((i * 7) % 20)}%` }} />
        </div>
        <span className="placeholder placeholder-xs rounded flex-shrink-0" style={{ width: 110 }} />
      </div>
    ))}
  </div>
);

/** Tiles matching ActiveSessionsCard: avatar + three lines. */
export const SessionTilesSkeleton = ({ tiles = 3 }: { tiles?: number }) => (
  <Row className="row-cols-1 row-cols-md-2 row-cols-xl-3 g-2 placeholder-glow" aria-hidden="true">
    {Array.from({ length: tiles }).map((_, i) => (
      <Col key={i}>
        <div className="d-flex align-items-center gap-2 border rounded p-2">
          <span className="placeholder rounded-circle flex-shrink-0" style={{ width: 36, height: 36 }} />
          <div className="flex-grow-1">
            <span className="placeholder rounded d-block mb-1" style={{ width: '70%', height: 14 }} />
            <span className="placeholder placeholder-xs rounded d-block mb-1" style={{ width: '50%' }} />
            <span className="placeholder placeholder-xs rounded d-block" style={{ width: '60%' }} />
          </div>
        </div>
      </Col>
    ))}
  </Row>
);

/** Whole card (header + body) for when the card itself is not mounted yet. */
export const CardSkeleton = ({ children, titleWidth = 160 }: { children: React.ReactNode; titleWidth?: number }) => (
  <Card className="h-100" aria-busy="true">
    <CardHeader className="d-flex align-items-center justify-content-between placeholder-glow">
      <span className="placeholder rounded" style={{ width: titleWidth, height: 18 }} />
      <span className="placeholder placeholder-xs rounded" style={{ width: 60 }} />
    </CardHeader>
    <CardBody className="pt-0">{children}</CardBody>
  </Card>
);

/** Matches the DataFlowModal banner. */
export const DataFlowBannerSkeleton = () => (
  <Card className="mt-3 mb-3 border" aria-busy="true">
    <CardBody className="py-3 px-4 placeholder-glow">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-3 flex-grow-1">
          <span className="placeholder rounded-circle flex-shrink-0" style={{ width: 48, height: 48 }} />
          <div className="flex-grow-1">
            <span className="placeholder rounded d-block mb-2" style={{ width: '35%', height: 16 }} />
            <span className="placeholder placeholder-sm rounded d-block" style={{ width: '60%' }} />
          </div>
        </div>
        <span className="placeholder rounded" style={{ width: 120, height: 38 }} />
      </div>
    </CardBody>
  </Card>
);

/** Full-page dashboard skeleton (route-level loading.tsx). */
export const DashboardPageSkeleton = () => (
  <>
    <Row className="pt-2 mt-2 mb-3">
      <Col md={12}>
        <DataFlowBannerSkeleton />
      </Col>
    </Row>
    <Row className="mb-3">
      <Col md={12}>
        <CardSkeleton titleWidth={140}>
          <SessionTilesSkeleton />
        </CardSkeleton>
      </Col>
    </Row>
    <Row className="mb-3">
      <Col md={12} xl={6} className="mb-3 mb-xl-0">
        <CardSkeleton>
          <ListRowsSkeleton />
        </CardSkeleton>
      </Col>
      <Col md={12} xl={6}>
        <CardSkeleton>
          <ListRowsSkeleton />
        </CardSkeleton>
      </Col>
    </Row>
  </>
);
