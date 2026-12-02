"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validations";
import { notifyError, notifySuccess } from "@/lib/notify";
import { APP_NAME, APP_TAGLINE, ORG_NAME } from "@/lib/constants";
import { AppLogoMark } from "@/components/layout/app-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { z } from "zod";

type LoginValues = z.infer<typeof loginSchema>;

function ConnexionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (
      !url ||
      !anon ||
      url.includes("YOUR_PROJECT") ||
      url.includes("placeholder") ||
      anon === "placeholder" ||
      anon.startsWith("your_")
    ) {
      notifyError(
        new Error("Supabase n'est pas configuré."),
        "Configuration manquante",
        "Renseignez URL et clé anon dans .env.local, puis redémarrez le serveur.",
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword(values);
      if (error) {
        notifyError(
          new Error("Identifiants incorrects ou compte inactif."),
          "Connexion refusée",
          "Vérifiez l'e-mail/mot de passe ou contactez un administrateur.",
        );
        return;
      }

      notifySuccess("Connexion réussie", {
        next: "Vous êtes redirigé vers le tableau de bord.",
      });
      const redirect = searchParams.get("redirect") || "/tableau-de-bord";
      router.push(redirect);
      router.refresh();
    } catch {
      notifyError(
        new Error("Impossible de joindre Supabase."),
        "Réseau / configuration",
        "Vérifiez l'URL du projet et votre connexion internet.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="relative z-10 w-full max-w-md border-slate-200/80 shadow-xl shadow-slate-900/5">
      <CardHeader className="space-y-3 text-center">
        <AppLogoMark
          size={56}
          className="mx-auto size-14 rounded-xl bg-black shadow-sm ring-1 ring-black/10"
        />
        <div>
          <CardTitle className="text-xl">{APP_NAME}</CardTitle>
          <CardDescription className="mt-2 text-pretty">
            {ORG_NAME}
            <br />
            {APP_TAGLINE}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="email">Adresse e-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="prenom.nom@srm-tta.ma"
              {...form.register("email")}
            />
            {form.formState.errors.email ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...form.register("password")}
            />
            {form.formState.errors.password ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Accès réservé au personnel autorisé. Contactez un administrateur pour
          obtenir un compte.
        </p>
      </CardContent>
    </Card>
  );
}

export default function ConnexionPage() {
  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-x-hidden bg-[radial-gradient(ellipse_at_top,_#e8eef5_0%,_#f7f8fa_45%,_#eef2f6_100%)] px-4 py-8 safe-pb">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.04)_1px,transparent_1px)] bg-size-[28px_28px]" />
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-md rounded-xl" />}>
        <ConnexionForm />
      </Suspense>
    </div>
  );
}
