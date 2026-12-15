import type { ApiError } from 'src/lib/axios';

import { z as zod } from 'zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';

import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';

import { FormHead } from 'src/auth/components/form-head';

import { useAuthContext } from '../../hooks';
import { getErrorMessage } from '../../utils';
import { signInWithPassword } from '../../context/jwt';

// ----------------------------------------------------------------------

export function JwtSignInView() {
  const { t } = useTranslation();
  const showPassword = useBoolean();
  const { checkUserSession } = useAuthContext();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const SignInSchema = zod.object({
    username: zod
      .string()
      .trim()
      .min(1, { message: t('auth.signIn.validation.usernameRequired') }),
    password: zod.string().min(1, { message: t('auth.signIn.validation.passwordRequired') }),
  });

  type SignInSchemaType = zod.infer<typeof SignInSchema>;

  const methods = useForm<SignInSchemaType>({
    resolver: zodResolver(SignInSchema),
    defaultValues: { username: '', password: '' },
  });

  const {
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = methods;

  const onSubmit = handleSubmit(async (data) => {
    setErrorMessage(null);
    try {
      await signInWithPassword(data);
      // GuestGuard tự chuyển trang khi đã authenticated.
      await checkUserSession?.();
    } catch (error) {
      const err = error as Partial<ApiError>;
      if (err.status === 401) {
        setError('password', {
          type: 'manual',
          message: t('auth.signIn.errors.invalidCredentials'),
        });
      } else if (err.status === 429) {
        setErrorMessage(t('auth.signIn.errors.tooManyAttempts'));
      } else if (err.status === 503) {
        setErrorMessage(t('auth.signIn.errors.notConfigured'));
      } else {
        setErrorMessage(getErrorMessage(error));
      }
    }
  });

  return (
    <>
      <FormHead title={t('auth.signIn.title')} sx={{ textAlign: { xs: 'center', md: 'left' } }} />

      {!!errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {errorMessage}
        </Alert>
      )}

      <Form methods={methods} onSubmit={onSubmit}>
        <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.Text
            name="username"
            label={t('auth.signIn.labels.username')}
            autoComplete="username"
            autoFocus
            slotProps={{ inputLabel: { shrink: true } }}
          />

          <Field.Text
            name="password"
            label={t('auth.signIn.labels.password')}
            type={showPassword.value ? 'text' : 'password'}
            autoComplete="current-password"
            slotProps={{
              inputLabel: { shrink: true },
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={showPassword.onToggle} edge="end">
                      <Iconify
                        icon={showPassword.value ? 'solar:eye-bold' : 'solar:eye-closed-bold'}
                      />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <Button
            fullWidth
            color="inherit"
            size="large"
            type="submit"
            variant="contained"
            loading={isSubmitting}
            loadingIndicator={t('auth.signIn.loading')}
          >
            {t('auth.signIn.buttons.signIn')}
          </Button>
        </Box>
      </Form>
    </>
  );
}
