import { Outlet } from 'react-router-dom';

export function ErrorLayout({ children }) {
  return (
    <div className="flex flex-col items-center justify-center grow min-h-[95vh] w-full px-5">
      {children || <Outlet />}
    </div>
  );
}
