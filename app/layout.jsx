import { NavigationFeedback } from "./feedback";
import "./style.css";
import "./portal.css";
export const metadata = {
  title: "SSLLC · Learning portal",
  robots: { index: false, follow: false },
};
export default function Root({ children }) {
  return (
    <html lang="en">
      <body>
        <NavigationFeedback />
        {children}
      </body>
    </html>
  );
}
