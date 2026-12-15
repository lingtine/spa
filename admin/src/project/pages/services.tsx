import type { Service } from '../api/types';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { PageHeader } from 'src/components/page-header';
import { CustomDataGrid } from 'src/components/custom-data-grid';

import { spaApi } from '../api/spa';
import { formatVND, useApiErrorMessage } from '../utils';
import { ServiceDialog } from '../components/service-dialog';

// ----------------------------------------------------------------------

export default function ServicesPage() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Service | null | undefined>(undefined); // undefined = đóng

  const { data, loading, error, reload, setData } = useRequest(() => spaApi.services.list(), []);

  const upsert = (s: Service) =>
    setData((list = []) =>
      list.some((x) => x.id === s.id) ? list.map((x) => (x.id === s.id ? s : x)) : [...list, s]
    );

  const toggle = async (s: Service) => {
    try {
      const updated = await spaApi.services.update(s.id, { active: !s.active });
      upsert(updated);
      enqueueSnackbar(
        t('services.toggled', {
          name: s.nameVi,
          state: t(updated.active ? 'services.on' : 'services.off'),
        }),
        { variant: 'success' }
      );
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  };

  const q = search.trim().toLowerCase();
  const rows = (data ?? []).filter(
    (s) => !q || [s.nameVi, s.nameEn, s.slug, s.category].some((v) => v.toLowerCase().includes(q))
  );

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('services.title')} | ${CONFIG.appName}`}</title>

      <PageHeader
        title={t('services.title')}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => setEditing(null)}
          >
            {t('services.new')}
          </Button>
        }
      />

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

      <CustomDataGrid<Service>
        rows={rows}
        loading={loading}
        onSearch={setSearch}
        onEdit={({ row }) => setEditing(row)}
        autoHeight
        initialState={{ pagination: { paginationModel: { pageSize: 20 } } }}
        columns={[
          { field: 'sortOrder', headerName: '#', width: 60 },
          { field: 'nameVi', headerName: t('services.nameVi'), flex: 1, minWidth: 200 },
          { field: 'nameEn', headerName: t('services.nameEn'), flex: 1, minWidth: 180 },
          { field: 'category', headerName: t('services.category'), width: 140 },
          {
            field: 'price',
            headerName: t('services.price'),
            width: 130,
            type: 'number',
            valueFormatter: (v: number) => formatVND(v),
          },
          { field: 'durationMin', headerName: t('services.duration'), width: 140, type: 'number' },
          {
            field: 'active',
            headerName: t('services.active'),
            width: 110,
            renderCell: ({ row }) => (
              <Switch checked={row.active} onChange={() => toggle(row)} size="small" />
            ),
          },
        ]}
      />

      <ServiceDialog
        open={editing !== undefined}
        service={editing ?? null}
        onClose={() => setEditing(undefined)}
        onSaved={upsert}
      />
    </DashboardContent>
  );
}
