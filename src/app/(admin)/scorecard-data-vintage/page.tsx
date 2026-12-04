'use client';

import React from 'react';
import { CrudGridPage } from '@/components/CrudGridPage';
import { makeCrudModal } from '@/components/crud/CrudFormModal';
import { scorecardDataVintageColumns } from './config/scorecard-data-vintage-column-config';

const buildItemPath = (item:any)=> ['metric'].map(k=>encodeURIComponent(item?.[k])).join('~');

const ScorecardDataVintageModal = makeCrudModal({
  title: 'Scorecard Data Vintage',
  apiEndpoint: '/api/scorecard-data-vintage',
  buildItemPath,
  fields: [
    { key:'metric', label:'Metric', type:'text', required:true, disabledOnEdit:true },
    { key:'scorecard_field', label:'Scorecard Field', type:'text', required:true },
    { key:'data_year', label:'Data Year', type:'number' },
    { key:'db_location', label:'DB Location', type:'text' },
    { key:'notes', label:'Notes', type:'textarea' },
  ],
});

const config: any = {
  apiEndpoint: '/api/scorecard-data-vintage',
  columns: scorecardDataVintageColumns,
  modalComponent: ScorecardDataVintageModal,
  buildItemPath,
  showActions: true,
  labels: {
    title: 'Scorecard Data Vintage',
    deleteConfirm: 'Are you sure you want to delete this Scorecard Data Vintage record?',
  },
};

export default function ScorecardDataVintagePage() {
  return <CrudGridPage config={config} />;
}
