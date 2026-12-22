import { Navigate, useParams } from "react-router-dom";

export function RedirectAnimalDetail() {
  const { id } = useParams();
  return <Navigate to={`/animal/${id}`} replace />;
}
