import React from 'react';
import { Col, Row } from 'react-bootstrap';
import ActiveSessionsCard from './components/ActiveSessionsCard';
import RecentAuditLogs from './components/RecentAuditLogs';
import RecentLoginHistory from './components/RecentLoginHistory';
import DataFlowModal from './components/DataFlowModal';

const Dashboard = () => {
    return (
        <>
            <Row className="pt-2 mt-2 mb-3">
                <Col md={12} xl={12}>
                    <DataFlowModal />
                </Col>
            </Row>

            <Row className="mb-3">
                <Col md={12} xl={12}>
                    <ActiveSessionsCard />
                </Col>
            </Row>

            <Row className="mb-3">
                <Col md={12} xl={6} className="mb-3 mb-xl-0">
                    <RecentAuditLogs />
                </Col>
                <Col md={12} xl={6}>
                    <RecentLoginHistory />
                </Col>
            </Row>
        </>
    );
};

export default Dashboard;
