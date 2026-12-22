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
import ConfirmDialog from 'src/components/confirm-dialog';

import { useServiceName, useApiErrorMessage } from '../utils';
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

  const nameOf = useServiceName();
  const [deactivating, setDeactivating] = useState<{ staff: StaffDetail; upcoming: number } | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const setActive = async (s: StaffDetail, active: boolean) => {
    setBusyId(s.id);
    try {
      upsert(await spaApi.staff.update(s.id, { active }));
      enqueueSnackbar(t(active ? 'staff.activated' : 'staff.deactivated', { name: s.name }), {
        variant: 'success',
      });
      setDeactivating(null);
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  /** Tắt KTV còn lịch sắp tới: hỏi lại, nêu số lịch (lịch cũ vẫn giữ KTV này). */
  const toggle = async (s: StaffDetail) => {
    if (s.active) {
      setBusyId(s.id);
      try {
        const { upcoming } = await spaApi.bookings.counts({ staffId: s.id });
        if (upcoming > 0) {
          setDeactivating({ staff: s, upcoming });
          setBusyId(null);
          return;
        }
      } catch {
        // Không đếm được thì vẫn cho tắt như cũ.
      }
    }
    await setActive(s, !s.active);
  };

  const serviceName = (id: string) => {
    const svc = services.data?.find((s) => s.id === id);
    return svc ? nameOf(svc) : id;
  };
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
              <Switch
                checked={row.active}
                disabled={busyId === row.id}
                onChange={() => toggle(row)}
                size="small"
                slotProps={{ input: { 'aria-label': t('staff.active') } }}
              />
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
        onTimeOffChange={(id, timeOff) =>
          setData((list = []) => list.map((x) => (x.id === id ? { ...x, timeOff } : x)))
        }
      />
      <ConfirmDialog
        open={!!deactivating}
        onClose={() => setDeactivating(null)}
        title={t('staff.deactivateTitle')}
        content={
          deactivating
            ? t('staff.deactivateConfirm', {
                name: deactivating.staff.name,
                n: deactivating.upcoming,
              })
            : ''
        }
        action={
          <Button
            variant="contained"
            color="warning"
            loading={!!busyId}
            onClick={() => deactivating && setActive(deactivating.staff, false)}
          >
            {t('staff.deactivate')}
          </Button>
        }
      />
    </DashboardContent>
  );
}
