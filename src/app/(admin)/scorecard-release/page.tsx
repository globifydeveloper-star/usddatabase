'use client';

import React from 'react';
import { CrudGridPage } from '@/components/CrudGridPage';
import { makeCrudModal } from '@/components/crud/CrudFormModal';
import { scorecardReleaseColumns } from './config/scorecard-release-column-config';

const buildItemPath = (item:any)=> ['id'].map(k=>encodeURIComponent(item?.[k])).join('~');

const ScorecardReleaseModal = makeCrudModal({
  title: 'Scorecard Release',
  apiEndpoint: '/api/scorecard-release',
  buildItemPath,
  fields: [
    { key:'id', label:'Id', type:'number', required:true, disabledOnEdit:true },
    { key:'release_date', label:'Release Date', type:'date', required:true },
    { key:'retrieved_on', label:'Retrieved On', type:'date', required:true },
    { key:'verified_on', label:'Verified On', type:'date', required:true },
    { key:'source_url', label:'Source Url', type:'text', required:true, full:true },
    { key:'release_summary', label:'Release Summary', type:'textarea' },
  ],
});

const config: any = {
  apiEndpoint: '/api/scorecard-release',
  columns: scorecardReleaseColumns,
  modalComponent: ScorecardReleaseModal,
  buildItemPath,
  showActions: true,
  labels: {
    title: 'Scorecard Release',
    deleteConfirm: 'Are you sure you want to delete this Scorecard Release record?',
  },
};

export default function ScorecardReleasePage() {
  return <CrudGridPage config={config} />;
}
