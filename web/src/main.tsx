import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { Tooltip } from "@base-ui/react/tooltip";
import { queryClient, router } from "./router";
import "./styles.css";

// Links from the first version used hash routes (/#/people); move them to the real path.
if (location.hash.startsWith("#/")) history.replaceState(null, "", location.hash.slice(1));

// The served HTML carries a <title> for crawlers and link previews; once the app runs,
// HeadContent renders its own, so drop the static one rather than keep two.
document.querySelector("head > title")?.remove();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* once one tooltip is showing, its neighbours open without the wait */}
      <Tooltip.Provider delay={450} closeDelay={0}>
        <RouterProvider router={router} />
      </Tooltip.Provider>
    </QueryClientProvider>
  </StrictMode>,
);
