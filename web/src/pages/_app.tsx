import "@/styles/globals.css";
import Head from "next/head";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/contexts/AuthContext";
import type { AppPropsWithLayout } from "@/types";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export default function App({ Component, pageProps }: AppPropsWithLayout) {
  const getLayout = Component.getLayout ?? ((page) => page);

  return (
    <AuthProvider>
      <Head>
        <title>RRHH Caramelos Watts — INF-312 Base de Datos I</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className={`${plusJakartaSans.variable} font-sans`}>
        {getLayout(<Component {...pageProps} />)}
      </div>
    </AuthProvider>
  );
}
