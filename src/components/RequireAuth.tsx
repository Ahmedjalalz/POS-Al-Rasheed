import { Navigate, useLocation } from "react-router-dom";
import { useInventoryStore } from "@/stores/inventoryStore";

const RequireAuth = ({ children }: { children: JSX.Element }) => {
  const appAuthed = useInventoryStore((s) => s.appAuthed);
  const location = useLocation();
  if (!appAuthed) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
};

export default RequireAuth;