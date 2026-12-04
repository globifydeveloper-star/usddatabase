'use client';

import React from 'react';
import { CrudGridPage } from '@/components/CrudGridPage';
import { makeCrudModal } from '@/components/crud/CrudFormModal';
import { schoolFederalAidStatusColumns } from './config/school-federal-aid-status-column-config';

const buildItemPath = (item:any)=> ['unitid'].map(k=>encodeURIComponent(item?.[k])).join('~');

const SchoolFederalAidStatusModal = makeCrudModal({
  title: 'Federal Aid Status',
  apiEndpoint: '/api/school-federal-aid-status',
  buildItemPath,
  fields: [
    { key:'unitid', label:'Unitid', type:'fk-school', required:true, disabledOnEdit:true },
    { key:'title_iv_eligibility_type', label:'Title IV Eligibility Type', type:'number' },
    { key:'pell_grant_rate', label:'Pell Grant Rate', type:'number' },
    { key:'ftft_federal_loan_rate', label:'FTFT Federal Loan Rate', type:'number' },
    { key:'federal_aid_status', label:'Federal Aid Status', type:'text' },
    { key:'fetched_on', label:'Fetched On', type:'date', required:true },
  ],
});

const config: any = {
  apiEndpoint: '/api/school-federal-aid-status',
  columns: schoolFederalAidStatusColumns,
  modalComponent: SchoolFederalAidStatusModal,
  buildItemPath,
  showActions: true,
  labels: {
    title: 'Federal Aid Status',
    deleteConfirm: 'Are you sure you want to delete this Federal Aid Status record?',
  },
};

export default function SchoolFederalAidStatusPage() {
  return <CrudGridPage config={config} />;
}
