"use client";

import { useActionState, type ReactNode } from "react";

import {
  requestEmailChangeAction,
  requestPhoneOtpAction,
  updateSellerNameAction,
  verifyPhoneOtpAction,
} from "@/app/(consumer-account)/account/settings/actions";
import {
  initialSettingsActionState,
  type SettingsActionState,
} from "@/app/(consumer-account)/account/settings/action-state";
import type { SellerProfile } from "@/lib/account/seller-profile";
import { Alert } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function StatusBanner({ state }: { state: SettingsActionState }) {
  if (state.status === "idle") return null;
  return (
    <Alert tone={state.status === "success" ? "success" : "danger"} className="mt-3">
      {state.message}
      {state.devOtp ? (
        <span className="mt-1 block font-mono text-[13px]">Dev OTP: {state.devOtp}</span>
      ) : null}
    </Alert>
  );
}

function SettingsSubmit({
  children,
  pending,
  disabled,
  secondary,
}: {
  children: ReactNode;
  pending?: boolean;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className={cn(
        "account-settings-submit",
        secondary && "account-settings-submit--secondary",
      )}
    >
      {pending ? "Duke u ruajtur…" : children}
    </button>
  );
}

export function AccountSettingsPanel({
  profile,
  emailTokenMessage,
}: {
  profile: SellerProfile;
  emailTokenMessage?: SettingsActionState | null;
}) {
  const [nameState, nameAction, namePending] = useActionState(
    updateSellerNameAction,
    initialSettingsActionState,
  );
  const [phoneState, phoneAction, phonePending] = useActionState(
    requestPhoneOtpAction,
    initialSettingsActionState,
  );
  const [otpState, otpAction, otpPending] = useActionState(
    verifyPhoneOtpAction,
    initialSettingsActionState,
  );
  const [emailState, emailAction, emailPending] = useActionState(
    requestEmailChangeAction,
    initialSettingsActionState,
  );

  return (
    <div className="account-settings-stack">
      {emailTokenMessage ? (
        <Alert tone={emailTokenMessage.status === "success" ? "success" : "danger"}>
          {emailTokenMessage.message}
        </Alert>
      ) : null}

      <section className="account-glass-section">
        <header className="account-glass-section__head">
          <h2 className="account-glass-section__title">Emri</h2>
          <p className="account-glass-section__hint">
            {profile.canChangeName
              ? "Mund ta ndryshosh tani (herë 30 ditë)."
              : profile.nameChangeAvailableAt
                ? `Mund ta ndryshosh pas ${profile.nameChangeAvailableAt.toLocaleDateString("sq-AL")}.`
                : "Ndryshimi i emrit: çdo 30 ditë."}
          </p>
        </header>
        <div className="account-glass-section__body">
          <form action={nameAction} className="space-y-4">
            <Field label="Emri i shfaqur">
              {({ id }) => (
                <Input
                  id={id}
                  name="name"
                  defaultValue={profile.name}
                  disabled={!profile.canChangeName || namePending}
                  maxLength={80}
                />
              )}
            </Field>
            <SettingsSubmit pending={namePending} disabled={!profile.canChangeName}>
              Ruaj emrin
            </SettingsSubmit>
            <StatusBanner state={nameState} />
          </form>
        </div>
      </section>

      <section className="account-glass-section">
        <header className="account-glass-section__head">
          <h2 className="account-glass-section__title">Email</h2>
          <p className="account-glass-section__hint">Adresa e lidhur me llogarinë tënde.</p>
        </header>
        <div className="account-glass-section__body">
          <p className="account-glass-section__value">{profile.email}</p>
          <p
            className={cn(
              "account-glass-section__status",
              profile.emailVerified
                ? "account-glass-section__status--ok"
                : "account-glass-section__status--warn",
            )}
          >
            {profile.emailVerified ? "I verifikuar" : "Jo i verifikuar"}
          </p>

          <hr className="account-glass-divider" />

          <form action={emailAction} className="space-y-4">
            <Field label="Email i ri">
              {({ id }) => (
                <Input
                  id={id}
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="email@example.com"
                />
              )}
            </Field>
            <SettingsSubmit pending={emailPending} secondary>
              Ndrysho emailin
            </SettingsSubmit>
            <StatusBanner state={emailState} />
          </form>
        </div>
      </section>

      <section className="account-glass-section">
        <header className="account-glass-section__head">
          <h2 className="account-glass-section__title">Telefoni</h2>
          <p className="account-glass-section__hint">Verifikimi për kontakt me blerësit.</p>
        </header>
        <div className="account-glass-section__body">
          {profile.phone ? (
            <p className="account-glass-section__value">{profile.phone}</p>
          ) : (
            <p className="account-glass-section__hint">Asnjë numër i verifikuar ende.</p>
          )}
          <p
            className={cn(
              "account-glass-section__status",
              profile.phoneVerified
                ? "account-glass-section__status--ok"
                : "text-muted-foreground",
            )}
          >
            {profile.phoneVerified ? "I verifikuar" : "Jo i verifikuar"}
          </p>

          <form action={phoneAction} className="mt-4 space-y-4">
            <Field label="Numri (WhatsApp / SMS)" hint="+383…">
              {({ id }) => (
                <Input
                  id={id}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+38344123456"
                  defaultValue={profile.phone ?? ""}
                />
              )}
            </Field>
            <SettingsSubmit pending={phonePending} secondary>
              Dërgo kodin
            </SettingsSubmit>
            <StatusBanner state={phoneState} />
          </form>

          <hr className="account-glass-divider" />

          <form action={otpAction} className="space-y-4">
            <Field label="Kodi 6-shifror">
              {({ id }) => (
                <Input
                  id={id}
                  name="code"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                />
              )}
            </Field>
            <SettingsSubmit pending={otpPending}>Verifiko telefonin</SettingsSubmit>
            <StatusBanner state={otpState} />
          </form>
        </div>
      </section>
    </div>
  );
}
