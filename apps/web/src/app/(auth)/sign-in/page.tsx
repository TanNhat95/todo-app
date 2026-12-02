import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getCurrent } from "@/features/auth/queries";
import { SignInCard } from "@/features/auth/components/sign-in-card";
import { SilentSso } from "@/features/auth/components/silent-sso";
import { safeNextPath } from "@/lib/safe-next-path";

type SignInPageProps = {
  searchParams?: {
    next?: string;
  };
};

const SignInPage = async ({ searchParams }: SignInPageProps) => {
  const user = await getCurrent();
  const next = safeNextPath(searchParams?.next ?? null);

  if (user) {
    redirect(next ?? "/");
  }

  return (
    <>
      <Suspense fallback={null}>
        <SilentSso />
      </Suspense>
      <SignInCard />
    </>
  );
};

export default SignInPage;
