import type { ResourceType } from '../api/types';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { PageHeader } from 'src/components/page-header';

import { spaApi } from '../api/spa';
import { useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

/** Loại phòng/giường và số lượng. Dịch vụ gắn loại phòng ở trang Dịch vụ. */
export default function ResourcesPage() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const { data, setData } = useRequest(() => spaApi.resources.list(), []);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    }
  };

  const add = () =>
    run(async () => {
      const r = await spaApi.resources.create({ name: name.trim(), quantity });
      setData((list = []) => [...list, r]);
      setName('');
      setQuantity(1);
    });

  const save = (r: ResourceType, change: Partial<ResourceType>) =>
    run(async () => {
      const u = await spaApi.resources.update(r.id, {
        name: change.name ?? r.name,
        quantity: change.quantity ?? r.quantity,
      });
      setData((list = []) => list.map((x) => (x.id === u.id ? u : x)));
      enqueueSnackbar(t('common.saved'), { variant: 'success' });
    });

  const remove = (r: ResourceType) =>
    run(async () => {
      await spaApi.resources.remove(r.id);
      setData((list = []) => list.filter((x) => x.id !== r.id));
    });

  return (
    <DashboardContent>
      <title>{`${t('resources.title')} | ${CONFIG.appName}`}</title>
      <PageHeader title={t('resources.title')} />
      <Alert severity="info" sx={{ mb: 3 }}>
        {t('resources.explain')}
      </Alert>
      <Card>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>{t('resources.name')}</TableCell>
              <TableCell width={160}>{t('resources.quantity')}</TableCell>
              <TableCell width={140}>{t('resources.services')}</TableCell>
              <TableCell width={60} />
            </TableRow>
          </TableHead>
          <TableBody>
            {(data ?? []).map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <TextField
                    size="small"
                    fullWidth
                    defaultValue={r.name}
                    onBlur={(e) =>
                      e.target.value.trim() &&
                      e.target.value !== r.name &&
                      save(r, { name: e.target.value.trim() })
                    }
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    size="small"
                    type="number"
                    defaultValue={r.quantity}
                    onBlur={(e) =>
                      Number(e.target.value) >= 1 &&
                      Number(e.target.value) !== r.quantity &&
                      save(r, { quantity: Number(e.target.value) })
                    }
                  />
                </TableCell>
                <TableCell>{r.serviceCount}</TableCell>
                <TableCell>
                  <IconButton
                    disabled={r.serviceCount > 0}
                    onClick={() => remove(r)}
                    title={r.serviceCount > 0 ? t('resources.inUse') : undefined}
                  >
                    <Iconify icon="solar:trash-bin-trash-bold" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Stack direction="row" spacing={1.5} sx={{ p: 2 }}>
          <TextField
            size="small"
            label={t('resources.name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            size="small"
            type="number"
            label={t('resources.quantity')}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
            sx={{ width: 120 }}
          />
          <Button
            variant="soft"
            startIcon={<Iconify icon="mingcute:add-line" />}
            disabled={!name.trim()}
            onClick={add}
          >
            {t('resources.add')}
          </Button>
        </Stack>
      </Card>
    </DashboardContent>
  );
}
