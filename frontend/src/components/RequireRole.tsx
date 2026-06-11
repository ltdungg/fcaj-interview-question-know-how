import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthContext } from '../context/AuthContext';

interface RequireRoleProps {
  children: ReactNode;
  roles: string[];
}

const RequireRole = ({ children, roles }: RequireRoleProps) => {
  const auth = useContext(AuthContext);

  if (auth?.loading) {
    return null;
  }

  if (!auth?.user) {
    return <Navigate to="/login" replace />;
  }

  if (!roles.includes(auth.user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default RequireRole;
