import { RouterProvider } from "react-router-dom";
import { router } from "@/router";
import { AuthProvider } from "@/features/auth";
import { Agentation } from "agentation";

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      {import.meta.env.DEV && <Agentation />}
    </AuthProvider>
  );
}
