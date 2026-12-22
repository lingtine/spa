import type { StaffDetail } from '../api/types';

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
import { useApiErrorMessage } from '../utils';
import { StaffDialog } from '../components/staff-dialog';

// ----------------------------------------------------------------------

export default function StaffPage() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const [editing, setEditing] = useState<StaffDetail | null | undefined>(undefined);
  const { data, loading, error, reload, setData } = useRequest(() => spaApi.staff.list(), []);
  const services = useRequest(() => spaApi.services.list(), []);

  const upsert = (s: StaffDetail) =>
    setData((list = []) =>
      list.some((x) => x.id === s.id) ? list.map((x) => (x.id === s.id ? s : x)) : [...list, s]
    );

  const toggle = async (s: StaffDetail) => {
    try {
      upsert(await spaApi.staff.update(s.id, { active: !s.active }));
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  };

  const serviceName = (id: string) => services.data?.find((s) => s.id === id)?.nameVi ?? id;
  const shiftSummary = (s: StaffDetail) =>
    [1, 2, 3, 4, 5, 6, 0]
      .map((d) => {
        const rows = s.shifts.filter((x) => x.weekday === d);
        return rows.length
          ? `${t(`weekdayShort.${d}`)} ${rows.map((r) => `${r.start}–${r.end}`).join(', ')}`
          : null;
      })
      .filter(Boolean)
      .join(' · ');

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('staff.title')} | ${CONFIG.appName}`}</title>
      <PageHeader
        title={t('staff.title')}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => setEditing(null)}
          >
            {t('staff.new')}
          </Button>
        }
      />
      <Alert severity="info" sx={{ mb: 3 }}>
        {t('staff.explain')}
      </Alert>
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
      <CustomDataGrid<StaffDetail>
        rows={data ?? []}
        loading={loading}
        onEdit={({ row }) => setEditing(row)}
        autoHeight
        getRowHeight={() => 'auto'}
        columns={[
          { field: 'sortOrder', headerName: '#', width: 60 },
          { field: 'name', headerName: t('staff.name'), width: 180 },
          {
            field: 'serviceIds',
            headerName: t('staff.services'),
            flex: 1,
            minWidth: 220,
            sortable: false,
            valueGetter: (_v, row) => row.serviceIds.map(serviceName).join(', '),
          },
          {
            field: 'shifts',
            headerName: t('staff.shifts'),
            flex: 1,
            minWidth: 260,
            sortable: false,
            valueGetter: (_v, row) => shiftSummary(row),
          },
          {
            field: 'active',
            headerName: t('staff.active'),
            width: 110,
            renderCell: ({ row }) => (
              <Switch checked={row.active} onChange={() => toggle(row)} size="small" />
            ),
          },
        ]}
      />
      <StaffDialog
        open={editing !== undefined}
        staff={editing ?? null}
        services={services.data ?? []}
        onClose={() => setEditing(undefined)}
        onSaved={upsert}
      />
    </DashboardContent>
  );
}
