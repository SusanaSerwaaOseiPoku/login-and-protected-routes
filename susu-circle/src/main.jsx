import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { GroupsProvider } from "./context/GroupsContext.js";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <GroupsProvider>
        <App />
      </GroupsProvider>
    </AuthProvider>
  </StrictMode>,
);
