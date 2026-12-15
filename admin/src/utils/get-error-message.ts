/**
 * Extract a meaningful error message from various error types
 * @param error The error object
 * @returns A user-friendly error message
 */
export function getErrorMessage(error: unknown): string {
  if (!error) {
    return 'An unknown error occurred';
  }

  // Handle Axios errors
  if (typeof error === 'object' && error !== null) {
    // Axios error format
    if ('response' in error && error.response) {
      const response = (error as any).response;

      // Server returned an error message
      if (response.data && typeof response.data === 'object') {
        if (response.data.message) {
          return response.data.message;
        }
        if (response.data.error) {
          return response.data.error;
        }
      }

      // Use HTTP status text if available
      if (response.statusText) {
        return `${response.status}: ${response.statusText}`;
      }

      // Fallback to status code
      if (response.status) {
        return `Error: ${response.status}`;
      }
    }

    // Error has a message property
    if ('message' in error && typeof (error as any).message === 'string') {
      return (error as any).message;
    }

    // Error has a toString method
    if (typeof (error as any).toString === 'function') {
      const errorString = (error as any).toString();
      if (errorString !== '[object Object]') {
        return errorString;
      }
    }
  }

  // Handle string errors
  if (typeof error === 'string') {
    return error;
  }

  // Fallback
  return 'An unexpected error occurred';
}
