import { Outfit } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "./components/ServiceWorkerRegister";

const outfit = Outfit({ subsets: ["latin"] });

export const metadata = {
  title: "My Overtime - ওভারটাইম ও বেতন হিসাব",
  description: "গার্মেন্টস শ্রমিকদের জন্য ওভারটাইম, বেতন ও পে-স্লিপ হিসাবের ফ্রি অ্যাপ। লগইন ছাড়াই ব্যবহার করুন; ডেটা থাকে শুধু আপনার ফোনে।",
  manifest: "/manifest.json?v=110",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "My Overtime",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn">
      <head>
        <link
          href="https://cdn.jsdelivr.net/npm/remixicon@3.5.0/fonts/remixicon.css"
          rel="stylesheet"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="#000000" />
        <link rel="apple-touch-icon" href="/hadi-icon.png" />
      </head>
      <body className={outfit.className}>
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
