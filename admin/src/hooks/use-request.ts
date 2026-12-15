import { useRef, useState, useEffect, useCallback } from 'react';

// ----------------------------------------------------------------------
// Gọi API kèm trạng thái loading/error; tự gọi lại khi deps đổi.
//   const { data, loading, error, reload } = useRequest(() => api.list(filters), [filters]);

export type UseRequestResult<T> = {
  data: T | undefined;
  loading: boolean;
  error: unknown;
  reload: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | undefined>>;
};

export function useRequest<T>(
  fn: () => Promise<T>,
  deps: React.DependencyList = []
): UseRequestResult<T> {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const callId = useRef(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const reload = useCallback(async () => {
    const id = ++callId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fnRef.current();
      // Bỏ kết quả của lần gọi cũ nếu đã có lần gọi mới hơn.
      if (id === callId.current) setData(result);
    } catch (e) {
      if (id === callId.current) setError(e);
    } finally {
      if (id === callId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, reload, setData };
}
