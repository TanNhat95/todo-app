import { redirect } from "next/navigation";

import { getCurrent } from "@/features/auth/queries";
import { SignUpCard } from "@/features/auth/components/sign-up-card";
import { safeNextPath } from "@/lib/safe-next-path";

type SignUpPageProps = {
  searchParams?: {
    next?: string;
  };
};

const SignUpPage = async ({ searchParams }: SignUpPageProps) => {
  const user = await getCurrent();
  const next = safeNextPath(searchParams?.next ?? null);

  if (user) {
    redirect(next ?? "/");
  }

  return <SignUpCard />;
};

export default SignUpPage;
