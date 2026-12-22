import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { CONFIG } from 'src/global-config';
import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { PageHeader } from 'src/components/page-header';

// ----------------------------------------------------------------------
// Xem trước Mini App: nhúng bản web của Mini App (worker sen-spa-miniapp) trong khung
// điện thoại. ?preview=1 bật chế độ xem trước ở Mini App (miniapp/src/preview.ts):
// dữ liệu đọc là thật, còn đặt/đổi/huỷ lịch và đăng nhập Zalo chỉ giả lập.

const BASE_URL = (import.meta.env.VITE_MINIAPP_PREVIEW_URL || 'http://localhost:3001').replace(/\/$/, '');

const DEVICES = {
  se: { label: 'iPhone SE', width: 375, height: 667 },
  iphone: { label: 'iPhone 15', width: 393, height: 852 },
  android: { label: 'Android', width: 412, height: 915 },
} as const;
type DeviceKey = keyof typeof DEVICES;

const SCREENS = ['/', '/services', '/booking', '/mine', '/profile'] as const;
type Screen = (typeof SCREENS)[number];

/** Bezel thickness around the screen, in px. */
const BEZEL = 12;

function useFitScale(height: number) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    // Header + page padding take about 230px; keep the whole phone visible.
    const fit = () => setScale(Math.min(1, Math.max(0.55, (window.innerHeight - 230) / (height + BEZEL * 2))));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [height]);
  return scale;
}

export default function MiniappPreviewPage() {
  const { t, i18n } = useTranslation('spa');
  const lang = i18n.language?.startsWith('en') ? 'en' : 'vi';
  const [device, setDevice] = useState<DeviceKey>('iphone');
  const [screen, setScreen] = useState<Screen>('/');
  const [nonce, setNonce] = useState(0);
  const [reset, setReset] = useState(false);
  const [loading, setLoading] = useState(true);
  const d = DEVICES[device];
  const scale = useFitScale(d.height);

  const src = `${BASE_URL}${screen}?preview=1&lang=${lang}${reset ? '&reset=1' : ''}`;
  const frameW = d.width + BEZEL * 2;
  const frameH = d.height + BEZEL * 2;

  const reload = (withReset = false) => {
    setReset(withReset);
    setLoading(true);
    setNonce((n) => n + 1);
  };

  return (
    <DashboardContent maxWidth="xl">
      <title>{`${t('miniappPreview.title')} | ${CONFIG.appName}`}</title>
      <PageHeader
        title={t('miniappPreview.title')}
        subtitle={t('miniappPreview.subtitle')}
        action={
          <Button
            variant="outlined"
            href={`${BASE_URL}${screen}?preview=1&lang=${lang}`}
            target="_blank"
            rel="noopener noreferrer"
            startIcon={<Iconify icon="eva:external-link-fill" />}
          >
            {t('miniappPreview.openTab')}
          </Button>
        }
      />

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={4} alignItems={{ xs: 'center', lg: 'flex-start' }}>
        {/* Phone */}
        <Box sx={{ width: frameW * scale, height: frameH * scale, flexShrink: 0, transition: 'width .3s, height .3s' }}>
          <Box
            sx={{
              width: frameW,
              height: frameH,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              transition: 'transform .3s',
              p: `${BEZEL}px`,
              borderRadius: '48px',
              bgcolor: 'grey.900',
              boxShadow: (theme) => theme.vars.customShadows.z24,
              position: 'relative',
            }}
          >
            <Box
              sx={{
                position: 'relative',
                width: d.width,
                height: d.height,
                borderRadius: '36px',
                overflow: 'hidden',
                bgcolor: 'common.white',
              }}
            >
              {loading && (
                <Stack alignItems="center" justifyContent="center" sx={{ position: 'absolute', inset: 0, color: 'text.disabled' }}>
                  <CircularProgress size={28} color="inherit" />
                </Stack>
              )}
              <Box
                component="iframe"
                key={`${device}-${nonce}`}
                src={src}
                title={t('miniappPreview.title')}
                onLoad={() => setLoading(false)}
                sx={{ border: 0, width: 1, height: 1, display: 'block', opacity: loading ? 0 : 1, transition: 'opacity .3s' }}
              />
            </Box>
          </Box>
        </Box>

        {/* Controls */}
        <Stack spacing={3} sx={{ width: 1, maxWidth: 420 }}>
          <Card sx={{ p: 3 }}>
            <Stack spacing={2.5}>
              <div>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  {t('miniappPreview.device')}
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={device}
                  onChange={(_, v: DeviceKey | null) => v && (setDevice(v), setLoading(true))}
                >
                  {(Object.keys(DEVICES) as DeviceKey[]).map((k) => (
                    <ToggleButton key={k} value={k}>
                      {DEVICES[k].label}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
                <Typography variant="caption" sx={{ display: 'block', mt: 0.75, color: 'text.secondary' }}>
                  {d.width} × {d.height}px{scale < 1 ? ` · ${Math.round(scale * 100)}%` : ''}
                </Typography>
              </div>

              <div>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  {t('miniappPreview.screen')}
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={screen}
                  onChange={(_, v: Screen | null) => v && (setScreen(v), setLoading(true))}
                  sx={{ flexWrap: 'wrap' }}
                >
                  {SCREENS.map((s) => (
                    <ToggleButton key={s} value={s}>
                      {t(`miniappPreview.screens.${s === '/' ? 'home' : s.slice(1)}`)}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
              </div>

              <Stack direction="row" spacing={1}>
                <Tooltip title={t('miniappPreview.reload')}>
                  <IconButton onClick={() => reload(false)} aria-label={t('miniappPreview.reload')}>
                    <Iconify icon="solar:restart-bold" />
                  </IconButton>
                </Tooltip>
                <Button
                  color="inherit"
                  variant="soft"
                  onClick={() => reload(true)}
                  startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
                >
                  {t('miniappPreview.reset')}
                </Button>
              </Stack>
            </Stack>
          </Card>

          <Alert severity="info" icon={<Iconify icon="solar:shield-check-bold" />}>
            {t('miniappPreview.safeNote')}
          </Alert>
          <Alert severity="warning" variant="outlined">
            {t('miniappPreview.zaloNote')}
          </Alert>
        </Stack>
      </Stack>
    </DashboardContent>
  );
}
