import type { DataGridProps, GridColDef, GridRowId, GridValidRowModel } from '@mui/x-data-grid';

import { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import {
  DataGrid,
  GridActionsCellItem,
  GridToolbarExport,
  GridToolbarContainer,
  GridToolbarColumnsButton,
  GridToolbarDensitySelector,
} from '@mui/x-data-grid';

import { useDebounce } from 'src/hooks';
import { dataGridLocales } from 'src/locales/mui-locales';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------
// Bảng dữ liệu dùng chung, chạy trên @mui/x-data-grid (MIT).
//  - Tìm kiếm phía server: truyền onSearch (debounce 400ms).
//  - Cột thao tác tự sinh khi có onView / onEdit / onDelete.
//  - filters: các ô lọc riêng của trang, hiển thị cạnh ô tìm kiếm.

type RowAction<R> = (params: { id: GridRowId; row: R }) => void;

export type CustomDataGridProps<R extends GridValidRowModel = any> = Omit<
  DataGridProps<R>,
  'rows' | 'columns'
> & {
  rows: R[];
  columns: GridColDef<R>[];
  onView?: RowAction<R>;
  onEdit?: RowAction<R>;
  onDelete?: RowAction<R>;
  onAdd?: () => void;
  addLabel?: string;
  onSearch?: (term: string) => void;
  searchValue?: string;
  searchPlaceholder?: string;
  /** Ô lọc / nút riêng của trang, hiện bên trái ô tìm kiếm. */
  filters?: React.ReactNode;
  /** Nút phụ ở góc phải toolbar (vd: Xuất Excel tuỳ biến). */
  headerButtons?: React.ReactNode;
  showExport?: boolean;
  /** Bọc trong Card (mặc định true). */
  card?: boolean;
};

export function CustomDataGrid<R extends GridValidRowModel = any>({
  rows,
  columns,
  onView,
  onEdit,
  onDelete,
  onAdd,
  addLabel,
  onSearch,
  searchValue = '',
  searchPlaceholder,
  filters,
  headerButtons,
  showExport = false,
  card = true,
  sx,
  slots,
  ...other
}: CustomDataGridProps<R>) {
  const { t, i18n } = useTranslation();
  const [term, setTerm] = useState(searchValue);
  const debounced = useDebounce(term, 400);

  // Giá trị tìm kiếm đổi từ bên ngoài (vd nút "Xoá bộ lọc", URL): đồng bộ lại ô tìm kiếm.
  useEffect(() => {
    setTerm(searchValue);
  }, [searchValue]);

  useEffect(() => {
    if (onSearch && debounced !== searchValue) onSearch(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const allColumns = useMemo<GridColDef<R>[]>(() => {
    if (!onView && !onEdit && !onDelete) return columns;
    const actions = {
      field: '__actions',
      type: 'actions',
      headerName: '',
      width: 40 * [onView, onEdit, onDelete].filter(Boolean).length + 16,
      getActions: ({ id, row }: { id: GridRowId; row: R }) =>
        [
          onView && (
            <GridActionsCellItem
              key="view"
              icon={<Iconify icon="solar:eye-bold" />}
              label={t('common.view', { defaultValue: 'Xem' })}
              onClick={() => onView({ id, row })}
            />
          ),
          onEdit && (
            <GridActionsCellItem
              key="edit"
              icon={<Iconify icon="solar:pen-bold" />}
              label={t('common.edit', { defaultValue: 'Sửa' })}
              onClick={() => onEdit({ id, row })}
            />
          ),
          onDelete && (
            <GridActionsCellItem
              key="delete"
              icon={<Iconify icon="solar:trash-bin-trash-bold" />}
              label={t('common.delete', { defaultValue: 'Xoá' })}
              onClick={() => onDelete({ id, row })}
              sx={{ color: 'error.main' }}
            />
          ),
        ].filter(Boolean) as React.ReactElement[],
    } as GridColDef<R>;
    return [...columns, actions];
  }, [columns, onView, onEdit, onDelete, t]);

  const toolbar = () => (
    <GridToolbarContainer sx={{ p: 2, gap: 1.5, flexWrap: 'wrap' }}>
      {onSearch && (
        <TextField
          size="small"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={searchPlaceholder ?? t('common.search', { defaultValue: 'Tìm kiếm...' })}
          sx={{ width: { xs: 1, sm: 260 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
              endAdornment: term ? (
                <IconButton size="small" onClick={() => setTerm('')}>
                  <Iconify icon="mingcute:close-line" width={16} />
                </IconButton>
              ) : null,
            },
          }}
        />
      )}
      {filters}
      <Box sx={{ flexGrow: 1 }} />
      <Stack direction="row" spacing={1} alignItems="center">
        <GridToolbarColumnsButton />
        <GridToolbarDensitySelector />
        {showExport && <GridToolbarExport />}
        {headerButtons}
        {onAdd && (
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={onAdd}
          >
            {addLabel ?? t('common.create', { defaultValue: 'Thêm' })}
          </Button>
        )}
      </Stack>
    </GridToolbarContainer>
  );

  const grid = (
    <DataGrid<R>
      rows={rows}
      columns={allColumns}
      disableRowSelectionOnClick
      pageSizeOptions={[10, 20, 50, 100]}
      localeText={dataGridLocales[i18n.language?.slice(0, 2)] ?? dataGridLocales.vi}
      slots={{ toolbar, ...slots }}
      sx={[{ minHeight: 400 }, ...(Array.isArray(sx) ? sx : [sx])]}
      {...other}
    />
  );

  return card ? <Card>{grid}</Card> : grid;
}

export default CustomDataGrid;
