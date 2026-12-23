import type { Package, CustomerPackage } from '../api/types';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { PageHeader } from 'src/components/page-header';
import { CustomDataGrid } from 'src/components/custom-data-grid';

import { spaApi } from '../api/spa';
import { PackageDialog } from '../components/package-dialog';
import { SellPackageDialog } from '../components/sell-package-dialog';
import { CustomerPackageDialog } from '../components/customer-package-dialog';
import {
  formatVND,
  formatDate,
  useServiceName,
  useApiErrorMessage,
  PACKAGE_STATE_COLOR,
} from '../utils';

// ----------------------------------------------------------------------

type TabKey = 'sold' | 'catalog';

/** Liệu trình: gói buổi trả trước. Tab "Đã bán" theo dõi số buổi của từng khách; tab "Bảng giá" là các gói đang bán. */
export default function PackagesPage() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const serviceName = useServiceName();
  const [tab, setTab] = useState<TabKey>('sold');
  const [params, setParams] = useState({ q: '', status: 'open', page: 0, pageSize: 50 });
  const [openId, setOpenId] = useState<string | null>(null);
  const [selling, setSelling] = useState(false);
  const [editing, setEditing] = useState<Package | null | undefined>(undefined); // undefined = đóng
  const [busyId, setBusyId] = useState<string | null>(null);

  const catalog = useRequest(() => spaApi.packages.list(), []);
  const services = useRequest(() => spaApi.services.list(), []);
  const sold = useRequest(
    () => spaApi.customerPackages.list({ ...params, status: params.status as 'open' | 'closed' | '' }),
    [params]
  );

  const upsertCatalog = (p: Package) =>
    catalog.setData((list = []) =>
      list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p]
    );
  const replaceSold = (p: CustomerPackage) =>
    sold.setData((d) => d && { ...d, items: d.items.map((x) => (x.id === p.id ? { ...x, ...p } : x)) });

  const toggleActive = async (p: Package) => {
    setBusyId(p.id);
    try {
      upsertCatalog(await spaApi.packages.update(p.id, { active: !p.active }));
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const error = tab === 'sold' ? sold.error : catalog.error;
  const noCatalog = !!catalog.data && catalog.data.length === 0;

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('packages.title')} | ${CONFIG.appName}`}</title>
      <PageHeader
        title={t('packages.title')}
        action={
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => {
                setTab('catalog');
                setEditing(null);
              }}
            >
              {t('packages.new')}
            </Button>
            <Button
              variant="contained"
              startIcon={<Iconify icon="solar:cart-plus-bold" />}
              disabled={noCatalog}
              onClick={() => setSelling(true)}
            >
              {t('packages.sell')}
            </Button>
          </Stack>
        }
      />

      <Alert severity="info" sx={{ mb: 3 }}>
        {noCatalog ? t('packages.emptyCatalogHelp') : t('packages.explain')}
      </Alert>

      {!!error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" onClick={tab === 'sold' ? sold.reload : catalog.reload}>
              {t('common.retry')}
            </Button>
          }
        >
          {t('common.loadError')}
        </Alert>
      )}

      <Tabs value={tab} onChange={(_e, v: TabKey) => setTab(v)} sx={{ mb: 3 }}>
        <Tab value="sold" label={t('packages.tabs.sold')} />
        <Tab value="catalog" label={t('packages.tabs.catalog')} />
      </Tabs>

      {tab === 'sold' && (
        <CustomDataGrid<CustomerPackage>
          rows={sold.data?.items ?? []}
          rowCount={sold.data?.total ?? 0}
          loading={sold.loading}
          paginationMode="server"
          paginationModel={{ page: params.page, pageSize: params.pageSize }}
          onPaginationModelChange={(m) => setParams((p) => ({ ...p, ...m }))}
          onSearch={(q) => setParams((p) => ({ ...p, q, page: 0 }))}
          searchPlaceholder={t('packages.searchPlaceholder')}
          onView={({ row }) => setOpenId(row.id)}
          autoHeight
          disableColumnSorting
          filters={
            <TextField
              select
              size="small"
              sx={{ minWidth: 200 }}
              label={t('customers.filter')}
              value={params.status}
              onChange={(e) => setParams((p) => ({ ...p, status: e.target.value, page: 0 }))}
            >
              <MenuItem value="open">{t('packages.filter.open')}</MenuItem>
              <MenuItem value="closed">{t('packages.filter.closed')}</MenuItem>
              <MenuItem value="">{t('common.all')}</MenuItem>
            </TextField>
          }
          columns={[
            {
              field: 'customer',
              headerName: t('bookings.customer'),
              flex: 1,
              minWidth: 170,
              renderCell: ({ row }) => (
                <Stack sx={{ lineHeight: 1.4 }}>
                  <Typography variant="body2">{row.customer.name}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {row.customer.phone}
                  </Typography>
                </Stack>
              ),
            },
            {
              field: 'nameVi',
              headerName: t('packages.package'),
              flex: 1.2,
              minWidth: 220,
              renderCell: ({ row }) => (
                <Stack sx={{ lineHeight: 1.4 }}>
                  <Typography variant="body2">{row.nameVi}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {serviceName(row.service)}
                  </Typography>
                </Stack>
              ),
            },
            {
              field: 'used',
              headerName: t('packages.used'),
              width: 150,
              renderCell: ({ row }) => (
                <Stack direction="row" spacing={1} alignItems="center">
                  <span>{`${row.used}/${row.totalSessions}`}</span>
                  {row.booked > 0 && (
                    <Label color="info">{t('packages.bookedBadge', { n: row.booked })}</Label>
                  )}
                </Stack>
              ),
            },
            { field: 'available', headerName: t('packages.available'), width: 110, type: 'number' },
            {
              field: 'expiresOn',
              headerName: t('packages.expiresOn'),
              width: 130,
              valueFormatter: (v: string | null) => (v ? formatDate(v) : t('packages.noExpiry')),
            },
            {
              field: 'state',
              headerName: t('customers.status'),
              width: 130,
              renderCell: ({ row }) => (
                <Label color={PACKAGE_STATE_COLOR[row.state]}>{t(`packages.state.${row.state}`)}</Label>
              ),
            },
            {
              field: 'price',
              headerName: t('packages.paid'),
              width: 130,
              type: 'number',
              valueFormatter: (v: number) => formatVND(v),
            },
            {
              field: 'createdAt',
              headerName: t('packages.purchasedAt'),
              width: 120,
              valueFormatter: (v: string) => formatDate(v),
            },
          ]}
        />
      )}

      {tab === 'catalog' && (
        <CustomDataGrid<Package>
          rows={catalog.data ?? []}
          loading={catalog.loading}
          onEdit={({ row }) => setEditing(row)}
          autoHeight
          disableColumnSorting
          initialState={{ pagination: { paginationModel: { pageSize: 20 } } }}
          columns={[
            { field: 'nameVi', headerName: t('packages.package'), flex: 1.2, minWidth: 220 },
            {
              field: 'service',
              headerName: t('packages.service'),
              flex: 1,
              minWidth: 180,
              valueGetter: (_v, r) => serviceName(r.service),
            },
            { field: 'sessions', headerName: t('packages.sessions'), width: 100, type: 'number' },
            {
              field: 'price',
              headerName: t('packages.price'),
              width: 130,
              type: 'number',
              valueFormatter: (v: number) => formatVND(v),
            },
            {
              field: 'perSession',
              headerName: t('packages.perSession'),
              width: 130,
              type: 'number',
              valueGetter: (_v, r) => Math.round(r.price / r.sessions),
              valueFormatter: (v: number) => formatVND(v),
            },
            {
              field: 'validDays',
              headerName: t('packages.validDays'),
              width: 130,
              valueFormatter: (v: number) => (v > 0 ? `${v} ${t('units.days')}` : t('packages.noExpiry')),
            },
            { field: 'soldCount', headerName: t('packages.soldCount'), width: 100, type: 'number' },
            {
              field: 'active',
              headerName: t('packages.active'),
              width: 110,
              renderCell: ({ row }) => (
                <Switch
                  size="small"
                  checked={row.active}
                  disabled={busyId === row.id}
                  onChange={() => toggleActive(row)}
                  slotProps={{ input: { 'aria-label': t('packages.active') } }}
                />
              ),
            },
          ]}
        />
      )}

      <PackageDialog
        open={editing !== undefined}
        pkg={editing ?? null}
        services={services.data ?? []}
        onClose={() => setEditing(undefined)}
        onSaved={upsertCatalog}
      />
      <SellPackageDialog
        open={selling}
        packages={catalog.data ?? []}
        onClose={() => setSelling(false)}
        onSold={() => {
          setTab('sold');
          sold.reload();
          catalog.reload();
        }}
      />
      <CustomerPackageDialog
        customerPackageId={openId}
        onClose={() => setOpenId(null)}
        onChanged={replaceSold}
      />
    </DashboardContent>
  );
}
