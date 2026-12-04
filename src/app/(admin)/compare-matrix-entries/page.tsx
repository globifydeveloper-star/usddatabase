'use client';

import React from 'react';
import { CrudGridPage } from '@/components/CrudGridPage';
import { makeCrudModal } from '@/components/crud/CrudFormModal';
import { compareMatrixEntriesColumns } from './config/compare-matrix-entries-column-config';

const buildItemPath = (item:any)=> ['id'].map(k=>encodeURIComponent(item?.[k])).join('~');

const CompareMatrixEntriesModal = makeCrudModal({
  title: 'Compare Matrix Entries',
  apiEndpoint: '/api/compare-matrix-entries',
  buildItemPath,
  fields: [
    { key:'user_id', label:'User Id', type:'number', required:true },
    { key:'unitid', label:'Unitid', type:'fk-school', required:true },
    { key:'cip_code', label:'Cip Code', type:'text' },
    { key:'credential_level', label:'Credential Level', type:'text' },
    { key:'program_name', label:'Program Name', type:'text' },
    { key:'credential_title', label:'Credential Title', type:'text' },
  ],
});

const config: any = {
  apiEndpoint: '/api/compare-matrix-entries',
  columns: compareMatrixEntriesColumns,
  modalComponent: CompareMatrixEntriesModal,
  buildItemPath,
  showActions: true,
  labels: {
    title: 'Compare Matrix Entries',
    deleteConfirm: 'Are you sure you want to delete this Compare Matrix Entries record?',
  },
};

export default function CompareMatrixEntriesPage() {
  return <CrudGridPage config={config} />;
}
