import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import CountrySelector from "@/components/CountrySelector";
import LanguageSetting from "@/components/LanguageSetting";
import { AppSetting, NotificationSetting, PermissionsSetting, ShareSetting, ThemeSetting } from "@/components/SettingsWidgets";
import { APP_VERSION } from "@/lib/appVersion";
import { getSessionUser } from "@/lib/auth";
import { getLang } from "@/lib/lang";
import { LEGAL_LINKS, legalInfo } from "@/lib/legal";
import { LEGAL_KEYS, t, type TranslationKey } from "@/lib/translations";

export const dynamic = "force-dynamic";
export const metadata = { title: "Paramètres", robots: { index: false } };

const ROW = "btn-ghost !flex min-h-12 w-full !justify-start gap-3 !px-4 !py-3 text-left text-base";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="glass space-y-3 p-5" aria-labelledby={id}>
      <h2 id={id} className="font-display text-lg font-bold text-white">{title}</h2>
      {children}
    </section>
  );
}

function LinkRow({ href, icon, label, hint }: { href: string; icon: string; label: string; hint?: string }) {
  return (
    <Link href={href} className={ROW}>
      <span aria-hidden="true" className="w-6 text-center text-lg">{icon}</span>
      <span>
        {label}
        {hint && <span className="block text-xs font-normal opacity-70">{hint}</span>}
      </span>
    </Link>
  );
}

/** Paramètres de l'application : compte, affichage (langue, thème, pays), application, autorisations, aide et « À propos ». */
export default async function SettingsPage() {
  const lang = getLang();
  const tr = (key: TranslationKey, vars?: Record<string, string | number>): string => t(key, vars, lang);
  const user = await getSessionUser();
  const name = process.env.NEXT_PUBLIC_APP_NAME || "KDDF Market";
  const info = legalInfo();
  const wa = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "").replace(/[^0-9]/g, "");
  const mail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || info.email;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">⚙️ {tr("settings.title")}</h1>
        <p className="mt-1 text-sm text-zinc-400">{tr("settings.subtitle")}</p>
      </div>

      <Section id="set-account" title={tr("settings.account")}>
        {user ? (
          <div className="space-y-2">
            <LinkRow href="/dashboard/settings" icon="👤" label={tr("settings.myProfile")} hint={tr("settings.myProfileHint")} />
            <LinkRow href="/securite" icon="🔐" label={tr("nav.accountSecurity")} hint={tr("settings.securityHint")} />
            <LinkRow href="/library" icon="📚" label={tr("nav.myPurchases")} hint={tr("settings.myPurchasesHint")} />
            <LinkRow href="/dashboard" icon="📊" label={tr("nav.creatorSpace")} hint={tr("settings.creatorHint")} />
            <form action="/auth/signout" method="post">
              <button className={ROW}>
                <span aria-hidden="true" className="w-6 text-center text-lg">🚪</span>
                <span>
                  {tr("nav.signOut")}
                  <span className="block text-xs font-normal opacity-70">{tr("settings.signOutHint")}</span>
                </span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-zinc-400">{tr("settings.signInHint")}</p>
            <LinkRow href="/login" icon="🔑" label={tr("nav.login")} />
            <LinkRow href="/login?mode=signup" icon="🚀" label={tr("nav.sellOn", { name })} />
          </div>
        )}
      </Section>

      <Section id="set-notifications" title={tr("notif.title")}>
        <NotificationSetting />
      </Section>

      <Section id="set-language" title={`🌐 ${tr("settings.language")}`}>
        <LanguageSetting />
      </Section>

      <Section id="set-theme" title={tr("settings.theme")}>
        <ThemeSetting />
      </Section>

      <Section id="set-region" title={tr("settings.region")}>
        <CountrySelector inline />
        <p className="text-xs text-zinc-400">{tr("settings.regionHint")}</p>
      </Section>

      <Section id="set-app" title={tr("settings.app")}>
        <AppSetting />
      </Section>

      <Section id="set-perms" title={tr("settings.permissions")}>
        <PermissionsSetting />
      </Section>

      <Section id="set-share" title={tr("settings.share")}>
        <ShareSetting />
      </Section>

      <Section id="set-help" title={tr("settings.help")}>
        <div className="space-y-2">
          <LinkRow href="/support" icon="💬" label={tr("settings.helpSupport")} hint={tr("settings.helpSupportHint")} />
          <LinkRow href="/suivre-commande" icon="📦" label={tr("settings.trackOrder")} hint={tr("settings.trackOrderHint")} />
          <LinkRow href="/remboursement" icon="🛡️" label={tr("settings.refund")} hint={tr("settings.refundHint")} />
        </div>
      </Section>

      <Section id="set-about" title={`ℹ️ ${tr("settings.about")}`}>
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt={name} width={56} height={56} className="rounded-xl" />
          <div>
            <p className="font-display text-lg font-bold text-white">{name}</p>
            <p className="text-xs text-zinc-400">{tr("settings.version")} {APP_VERSION}</p>
          </div>
        </div>
        <p className="text-sm text-zinc-300">{tr("settings.aboutText")}</p>
        <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-zinc-400">{tr("settings.publisher")}</dt>
          <dd className="text-zinc-200">{info.name}</dd>
          <dt className="text-zinc-400">{tr("settings.country")}</dt>
          <dd className="text-zinc-200">{tr("settings.countryValue")}</dd>
          <dt className="text-zinc-400">{tr("settings.contact")}</dt>
          <dd className="min-w-0 break-words text-zinc-200">
            {mail && <a href={`mailto:${mail}`} className="underline">{mail}</a>}
            {wa && <><br /><a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="underline">WhatsApp</a></>}
          </dd>
        </dl>
        <div className="space-y-1 border-t border-white/10 pt-3">
          <p className="label !mb-1">{tr("settings.legal")}</p>
          <ul className="space-y-1 text-sm">
            {LEGAL_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="underline hover:text-white">{LEGAL_KEYS[l.href] ? tr(LEGAL_KEYS[l.href]) : l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-zinc-500">© {new Date().getFullYear()} {name}</p>
      </Section>

      <p className="text-center text-sm">
        <Link href="/" className="underline text-zinc-400 hover:text-white">{tr("settings.back")}</Link>
      </p>
    </div>
  );
}
