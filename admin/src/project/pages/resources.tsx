import type { ResourceType } from '../api/types';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import Skeleton from '@mui/material/Skeleton';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import TableContainer from '@mui/material/TableContainer';

import { useRequest } from 'src/hooks';
import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { useSnackbar } from 'src/components/snackbar';
import { PageHeader } from 'src/components/page-header';
import ConfirmDialog from 'src/components/confirm-dialog';
import EmptyContent from 'src/components/empty-content';

import { spaApi } from '../api/spa';
import { useApiErrorMessage } from '../utils';

// ----------------------------------------------------------------------

type Draft = { name: string; quantity: string };

/** Lỗi theo trường, giống resourceSchema ở server (tên 1–80 ký tự, số lượng 1–100). */
function validate(d: Draft) {
  const q = Number(d.quantity);
  return {
    name: !d.name.trim() ? 'required' : d.name.trim().length > 80 ? 'nameTooLong' : null,
    quantity: !Number.isInteger(q) || q < 1 || q > 100 ? 'quantityRange' : null,
  };
}

/** Loại phòng/giường và số lượng. Dịch vụ gắn loại phòng ở trang Dịch vụ. */
export default function ResourcesPage() {
  const { t } = useTranslation('spa');
  const { enqueueSnackbar } = useSnackbar();
  const errorMessage = useApiErrorMessage();
  const { data, loading, error, reload, setData } = useRequest(() => spaApi.resources.list(), []);
  const [editing, setEditing] = useState<{ id: string; draft: Draft } | null>(null);
  const [newDraft, setNewDraft] = useState<Draft>({ name: '', quantity: '1' });
  const [triedNew, setTriedNew] = useState(false);
  const [removing, setRemoving] = useState<ResourceType | null>(null);
  const [busy, setBusy] = useState(false);

  const msg = (code: string | null) =>
    code ? (code === 'required' ? t('zod.required') : t(`resources.${code}`)) : undefined;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      enqueueSnackbar(errorMessage(e), { variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const newErrors = validate(newDraft);
  const add = () => {
    setTriedNew(true);
    if (newErrors.name || newErrors.quantity) return;
    run(async () => {
      const r = await spaApi.resources.create({
        name: newDraft.name.trim(),
        quantity: Number(newDraft.quantity),
      });
      setData((list = []) => [...list, r]);
      setNewDraft({ name: '', quantity: '1' });
      setTriedNew(false);
      enqueueSnackbar(t('resources.added', { name: r.name }), { variant: 'success' });
    });
  };

  const editErrors = editing ? validate(editing.draft) : { name: null, quantity: null };
  const save = () => {
    if (!editing || editErrors.name || editErrors.quantity) return;
    run(async () => {
      const u = await spaApi.resources.update(editing.id, {
        name: editing.draft.name.trim(),
        quantity: Number(editing.draft.quantity),
      });
      setData((list = []) => list.map((x) => (x.id === u.id ? u : x)));
      setEditing(null);
      enqueueSnackbar(t('common.saved'), { variant: 'success' });
    });
  };

  const remove = () =>
    run(async () => {
      if (!removing) return;
      await spaApi.resources.remove(removing.id);
      setData((list = []) => list.filter((x) => x.id !== removing.id));
      enqueueSnackbar(t('resources.removed', { name: removing.name }), { variant: 'success' });
      setRemoving(null);
    });

  const items = data ?? [];

  return (
    <DashboardContent>
      <title>{`${t('resources.title')} | ${CONFIG.appName}`}</title>
      <PageHeader title={t('resources.title')} />
      <Alert severity="info" sx={{ mb: 3 }}>
        {t('resources.explain')}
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
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('resources.name')}</TableCell>
                <TableCell width={160}>{t('resources.quantity')}</TableCell>
                <TableCell width={140}>{t('resources.services')}</TableCell>
                <TableCell width={110} />
              </TableRow>
            </TableHead>
            <TableBody>
              {loading &&
                !data &&
                Array.from({ length: 3 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={4}>
                      <Skeleton height={32} />
                    </TableCell>
                  </TableRow>
                ))}
              {data && items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4}>
                    <EmptyContent
                      title={t('resources.empty')}
                      description={t('resources.emptyHelp')}
                      sx={{ py: 4 }}
                    />
                  </TableCell>
                </TableRow>
              )}
              {items.map((r) =>
                editing?.id === r.id ? (
                  <TableRow key={r.id}>
                    <TableCell>
                      <TextField
                        size="small"
                        fullWidth
                        autoFocus
                        value={editing.draft.name}
                        error={!!editErrors.name}
                        helperText={msg(editErrors.name)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            draft: { ...editing.draft, name: e.target.value },
                          })
                        }
                        onKeyDown={(e) => e.key === 'Enter' && save()}
                        slotProps={{ htmlInput: { 'aria-label': t('resources.name') } }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        type="number"
                        value={editing.draft.quantity}
                        error={!!editErrors.quantity}
                        helperText={msg(editErrors.quantity)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            draft: { ...editing.draft, quantity: e.target.value },
                          })
                        }
                        onKeyDown={(e) => e.key === 'Enter' && save()}
                        slotProps={{
                          htmlInput: { min: 1, max: 100, 'aria-label': t('resources.quantity') },
                        }}
                      />
                    </TableCell>
                    <TableCell>{r.serviceCount}</TableCell>
                    <TableCell>
                      <Stack direction="row">
                        <IconButton
                          color="primary"
                          aria-label={t('common.save')}
                          disabled={busy || !!editErrors.name || !!editErrors.quantity}
                          onClick={save}
                        >
                          <Iconify icon="eva:checkmark-fill" />
                        </IconButton>
                        <IconButton
                          aria-label={t('common.cancel')}
                          onClick={() => setEditing(null)}
                        >
                          <Iconify icon="mingcute:close-line" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow key={r.id} hover>
                    <TableCell>{r.name}</TableCell>
                    <TableCell>{r.quantity}</TableCell>
                    <TableCell>{r.serviceCount}</TableCell>
                    <TableCell>
                      <Stack direction="row">
                        <IconButton
                          aria-label={t('common.edit')}
                          onClick={() =>
                            setEditing({
                              id: r.id,
                              draft: { name: r.name, quantity: String(r.quantity) },
                            })
                          }
                        >
                          <Iconify icon="solar:pen-bold" />
                        </IconButton>
                        <Tooltip
                          title={r.serviceCount > 0 ? t('resources.inUse') : t('common.delete')}
                        >
                          <span>
                            <IconButton
                              aria-label={t('common.delete')}
                              disabled={r.serviceCount > 0}
                              onClick={() => setRemoving(r)}
                            >
                              <Iconify icon="solar:trash-bin-trash-bold" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                )
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ p: 2 }}
          alignItems="flex-start"
        >
          <TextField
            size="small"
            label={t('resources.name')}
            placeholder={t('resources.namePh')}
            value={newDraft.name}
            error={triedNew && !!newErrors.name}
            helperText={triedNew ? msg(newErrors.name) : undefined}
            onChange={(e) => setNewDraft((d) => ({ ...d, name: e.target.value }))}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <TextField
            size="small"
            type="number"
            label={t('resources.quantity')}
            value={newDraft.quantity}
            error={triedNew && !!newErrors.quantity}
            helperText={triedNew ? msg(newErrors.quantity) : undefined}
            onChange={(e) => setNewDraft((d) => ({ ...d, quantity: e.target.value }))}
            slotProps={{ htmlInput: { min: 1, max: 100 } }}
            sx={{ width: 120 }}
          />
          <Button
            variant="soft"
            startIcon={<Iconify icon="mingcute:add-line" />}
            loading={busy && !editing && !removing}
            onClick={add}
            sx={{ mt: { sm: 0.25 } }}
          >
            {t('resources.add')}
          </Button>
        </Stack>
      </Card>

      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={t('resources.removeTitle')}
        content={removing ? t('resources.removeConfirm', { name: removing.name }) : ''}
        action={
          <Button variant="contained" color="error" loading={busy} onClick={remove}>
            {t('common.delete')}
          </Button>
        }
      />
    </DashboardContent>
  );
}
