'use client';

import React from 'react';
import { CrudGridPage } from '@/components/CrudGridPage';
import { makeCrudModal } from '@/components/crud/CrudFormModal';
import { scorecardAdmissionsFlagsColumns } from './config/scorecard-admissions-flags-column-config';

const buildItemPath = (item:any)=> ['unitid'].map(k=>encodeURIComponent(item?.[k])).join('~');

const ScorecardAdmissionsFlagsModal = makeCrudModal({
  title: 'Scorecard Admissions Flags',
  apiEndpoint: '/api/scorecard-admissions-flags',
  buildItemPath,
  fields: [
    { key:'unitid', label:'Unitid', type:'fk-school', required:true, disabledOnEdit:true },
    { key:'open_admissions_policy', label:'Open Admissions Policy', type:'number' },
    { key:'test_requirements_api', label:'Test Requirements (API)', type:'number' },
    { key:'admission_rate_api', label:'Admission Rate (API)', type:'number' },
    { key:'fetched_on', label:'Fetched On', type:'date', required:true },
  ],
});

const config: any = {
  apiEndpoint: '/api/scorecard-admissions-flags',
  columns: scorecardAdmissionsFlagsColumns,
  modalComponent: ScorecardAdmissionsFlagsModal,
  buildItemPath,
  showActions: true,
  labels: {
    title: 'Scorecard Admissions Flags',
    deleteConfirm: 'Are you sure you want to delete this Scorecard Admissions Flags record?',
  },
};

export default function ScorecardAdmissionsFlagsPage() {
  return <CrudGridPage config={config} />;
}
