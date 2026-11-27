import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorLayout } from '@/layouts';
import { Error403 } from './pages/error-403';
import { Error404 } from './pages/error-404';
import { Error500 } from './pages/error-500';

export default function ErrorFeature() {
  return (
    <Routes>
      <Route element={<ErrorLayout />}>
        <Route index element={<Error404 />} />
        <Route path="403" element={<Error403 />} />
        <Route path="404" element={<Error404 />} />
        <Route path="500" element={<Error500 />} />
        <Route path="*" element={<Navigate to="/error/404" replace />} />
      </Route>
    </Routes>
  );
}
