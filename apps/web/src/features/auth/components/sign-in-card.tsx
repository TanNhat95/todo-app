"use client";

import { z } from "zod";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from "react-icons/fa";
import { useForm } from "react-hook-form";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";

import { signInWithOidc, signUpWithGithub, signUpWithGoogle } from "@/lib/oauth";
import { safeNextPath } from "@/lib/safe-next-path";
import { DottedSeparator } from "@/components/dotted-separator";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";

import { loginSchema } from "../schemas";
import { useLogin } from "../api/use-login";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const SignInCard = () => {
  const { mutate, isPending } = useLogin();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const signUpHref = next
    ? `/sign-up?next=${encodeURIComponent(next)}`
    : "/sign-up";


  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: isDemoMode ? "demo@local.dev" : "",
      password: isDemoMode ? "demo1234" : "",
    },
  });

  const onSubmit = (values: z.infer<typeof loginSchema>) => {
    mutate({ json: values });
  };

  return (
    <Card className="w-full h-full md:w-[487px] border-none shadow-none">
      <CardHeader className="flex items-center justify-center text-center p-7">
        <CardTitle className="text-2xl">
          Welcome back!
        </CardTitle>
        {isDemoMode && (
          <p className="text-sm text-muted-foreground pt-2">
            Demo mode (no Appwrite). Use{" "}
            <span className="font-medium text-foreground">demo@local.dev</span> /{" "}
            <span className="font-medium text-foreground">demo1234</span>.
            In-memory demo — Google OAuth needs Nest + Google client credentials.
          </p>
        )}
      </CardHeader>
      <div className="px-7">
        <DottedSeparator  />
      </div>
      <CardContent className="p-7">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              name="email"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      {...field}
                      type="email"
                      placeholder="Enter email address"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="password"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      {...field}
                      type="password"
                      placeholder="Enter password"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button disabled={isPending} size="lg" className="w-full">
              Login
            </Button>
          </form>
        </Form>
      </CardContent>
      {!isDemoMode ? (
        <>
          <div className="px-7">
            <DottedSeparator />
          </div>
          <CardContent className="p-7 flex flex-col gap-y-4">
            <Button
              onClick={() => signInWithOidc(next ?? undefined)}
              disabled={isPending}
              size="lg"
              className="w-full"
            >
              Login with SSO
            </Button>
            <Button
              onClick={() => signUpWithGoogle(next ?? undefined)}
              disabled={isPending}
              variant="secondary"
              size="lg"
              className="w-full"
            >
              <FcGoogle className="mr-2 size-5" />
              Login with Google
            </Button>
            <Button
              onClick={() => signUpWithGithub()}
              disabled={isPending}
              variant="secondary"
              size="lg"
              className="w-full"
            >
              <FaGithub className="mr-2 size-5" />
              Login with Github
            </Button>
          </CardContent>
        </>
      ) : (
        <>
          <div className="px-7">
            <DottedSeparator />
          </div>
          <CardContent className="p-7">
            <p className="text-center text-sm text-muted-foreground">
              Google and GitHub login are disabled in demo mode.
            </p>
          </CardContent>
        </>
      )}
      <div className="px-7">
        <DottedSeparator />
      </div>
      <CardContent className="p-7 flex items-center justify-center">
        <p>
          Don&apos;t have an account?
          <Link href={signUpHref}>
            <span className="text-blue-700">&nbsp;Sign Up</span>
          </Link>
        </p>
      </CardContent>
    </Card>
  );
};
