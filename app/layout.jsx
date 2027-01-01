import { Suspense } from "react";
import { NavigationFeedback } from "./feedback";
import "./style.css";
import "./portal.css";
import "@fontsource-variable/dm-sans";

import "./academy.css";
export const metadata = {
  title: "SSLLC · Learning portal",
  robots: { index: false, follow: false },
};
export default function Root({ children }) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={null}>
          <NavigationFeedback />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
