import type { Customer } from '../api/types';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { PageHeader } from 'src/components/page-header';
import { CustomDataGrid } from 'src/components/custom-data-grid';

import { spaApi } from '../api/spa';
import { formatVND } from '../utils';
import { CustomerDialog } from '../components/customer-dialog';

// ----------------------------------------------------------------------

export default function CustomersPage() {
  const { t } = useTranslation('spa');
  const [params, setParams] = useState({ q: '', filter: '', page: 0, pageSize: 50 });
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, loading, error, reload, setData } = useRequest(
    () => spaApi.customers.list(params),
    [params]
  );

  const replace = (c: Customer) =>
    setData((d) => d && { ...d, items: d.items.map((x) => (x.id === c.id ? c : x)) });

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('customers.title')} | ${CONFIG.appName}`}</title>
      <PageHeader title={t('customers.title')} />
      {!!error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" onClick={reload}>
              {t('common.retry')}
            </Button>
          }
        >
          {t('common.loadError')}
        </Alert>
      )}
      <CustomDataGrid<Customer>
        rows={data?.items ?? []}
        rowCount={data?.total ?? 0}
        loading={loading}
        paginationMode="server"
        paginationModel={{ page: params.page, pageSize: params.pageSize }}
        onPaginationModelChange={(m) => setParams((p) => ({ ...p, ...m }))}
        onSearch={(q) => setParams((p) => ({ ...p, q, page: 0 }))}
        searchPlaceholder={t('customers.searchPlaceholder')}
        onView={({ row }) => setOpenId(row.id)}
        autoHeight
        disableColumnSorting
        filters={
          <TextField
            select
            size="small"
            sx={{ minWidth: 180 }}
            label={t('customers.filter')}
            value={params.filter}
            onChange={(e) => setParams((p) => ({ ...p, filter: e.target.value, page: 0 }))}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            <MenuItem value="regular">{t('customers.regular')}</MenuItem>
            <MenuItem value="noshow">{t('customers.hasNoShow')}</MenuItem>
            <MenuItem value="blocked">{t('customers.blocked')}</MenuItem>
          </TextField>
        }
        columns={[
          { field: 'name', headerName: t('bookings.customer'), flex: 1, minWidth: 180 },
          { field: 'phone', headerName: t('bookings.phone'), width: 130 },
          { field: 'visitCount', headerName: t('customers.visits'), width: 110, type: 'number' },
          {
            field: 'noShowCount',
            headerName: t('customers.noShows'),
            width: 110,
            type: 'number',
            renderCell: ({ row }) =>
              row.noShowCount ? <Label color="warning">{row.noShowCount}</Label> : 0,
          },
          {
            field: 'totalSpent',
            headerName: t('customers.spent'),
            width: 140,
            type: 'number',
            valueFormatter: (v: number) => formatVND(v),
          },
          {
            field: 'blocked',
            headerName: t('customers.status'),
            width: 120,
            renderCell: ({ row }) =>
              row.blocked ? <Label color="error">{t('customers.blocked')}</Label> : null,
          },
          { field: 'note', headerName: t('customers.note'), flex: 1, minWidth: 160 },
        ]}
      />
      <CustomerDialog customerId={openId} onClose={() => setOpenId(null)} onSaved={replace} />
    </DashboardContent>
  );
}
