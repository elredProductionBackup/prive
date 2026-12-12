import type { Metadata, Viewport } from "next"
import "@fontsource-variable/inter"
import "lenis/dist/lenis.css"
import "./globals.css"
import { mencken, menckenHead } from "./fonts"
import { DEFAULT_DESCRIPTION, HOME_TITLE, ORG_LD, SITE_NAME, SITE_URL, pageMetadata } from "@/lib/seo"
import Header from "@/components/site/Header"
import ApplyButton from "@/components/site/ApplyButton"
import Modals from "@/components/site/Modals"
import SmoothScroll from "@/components/site/SmoothScroll"
import Reveal from "@/components/site/Reveal"
import InvitationModal from "@/components/site/InvitationModal"
import CookieConsent from "@/components/site/CookieConsent"
import { CONSENT_COOKIE, CONSENT_VERSION } from "@/lib/consent"

// Google Tag Manager container. The Meta pixel and other tags are added inside GTM, not in this code.
// GTM is only loaded once the visitor allows analytics or advertising cookies (see lib/consent.ts).
const GTM_ID = "GTM-PN4B367L"

// Runs first on every page: Google Consent Mode starts with everything denied, and GTM is loaded
// straight away only for a returning visitor who already allowed it. New visitors see the cookie
// banner (components/site/CookieConsent.tsx), which loads GTM if they accept.
const CONSENT_SCRIPT = `
window.dataLayer=window.dataLayer||[];
window.gtag=function(){dataLayer.push(arguments)};
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});
gtag('set','ads_data_redaction',true);
window.__priveLoadGtm=function(){
  if(window.__priveGtm)return;window.__priveGtm=1;
  dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});
  var j=document.createElement('script');j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id=${GTM_ID}';
  document.head.appendChild(j);
};
try{
  var m=document.cookie.match(/(?:^|; )${CONSENT_COOKIE}=${CONSENT_VERSION}\\.([01])\\.([01])/);
  if(m){
    var a=m[1]==='1',d=m[2]==='1',g=d?'granted':'denied';
    gtag('consent','update',{analytics_storage:a?'granted':'denied',ad_storage:g,ad_user_data:g,ad_personalization:g});
    dataLayer.push({event:'cookie_consent_update',consent_analytics:a,consent_ads:d});
    if(a||d)window.__priveLoadGtm();
  }
}catch(e){}
`

export const metadata: Metadata = {
    ...pageMetadata({ title: HOME_TITLE, description: DEFAULT_DESCRIPTION, path: "/" }),
    metadataBase: new URL(SITE_URL),
    title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
    applicationName: SITE_NAME,
    // Meta (Facebook) domain verification for theprive.network
    verification: { other: { "facebook-domain-verification": "tliv4kbcytighz4i275brrif8evxga" } },
}

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: "#1a1814",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${mencken.variable} ${menckenHead.variable}`} suppressHydrationWarning>
            <head>
                {/* Cookie consent defaults + GTM loader. Must stay first so nothing tracks before consent. */}
                <script dangerouslySetInnerHTML={{ __html: CONSENT_SCRIPT }} />
                {/* Hide reveal elements only when JavaScript runs, so content is never lost without it */}
                <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('reveal-ready')" }} />
                {/* Tells Google who Privé is (organisation, address, profiles), so it isn't mixed up with other "Privé" brands */}
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_LD) }} />
                <link rel="preconnect" href="https://assets-pretest.elred.io" />
                <link rel="preconnect" href="https://res.cloudinary.com" />
                <link rel="preconnect" href="https://framerusercontent.com" />
            </head>
            <body>
                <SmoothScroll />
                <Header />
                {children}
                <ApplyButton />
                <Reveal />
                <Modals />
                <InvitationModal />
                <CookieConsent />
            </body>
        </html>
    )
}
