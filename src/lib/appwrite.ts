import "server-only";

import {
  Client,
  Account,
  Users,
  Databases,
} from "node-appwrite";
import { cookies } from "next/headers";

import { AUTH_COOKIE } from "@/features/auth/constants";
import { DEMO_MODE } from "@/lib/demo/constants";
import {
  createDemoAccount,
  createDemoDatabases,
  createDemoUsers,
  parseDemoSession,
} from "@/lib/demo/clients";

export async function createSessionClient() {
  if (DEMO_MODE) {
    const session = await cookies().get(AUTH_COOKIE);
    const userId = parseDemoSession(session?.value);
    if (!userId) {
      throw new Error("Unauthorized");
    }

    return {
      get account() {
        return createDemoAccount(userId) as unknown as Account;
      },
      get databases() {
        return createDemoDatabases() as unknown as Databases;
      },
    };
  }

  const client = new Client()
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT!);

  const session = await cookies().get(AUTH_COOKIE);

  if (!session || !session.value) {
    throw new Error("Unauthorized");
  }

  client.setSession(session.value);

  return {
    get account() {
      return new Account(client);
    },
    get databases() {
      return new Databases(client);
    }
  };
};

export async function createAdminClient() {
  if (DEMO_MODE) {
    return {
      get account() {
        return createDemoAccount() as unknown as Account;
      },
      get users() {
        return createDemoUsers() as unknown as Users;
      }
    };
  }

  const client = new Client()
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT!)
    .setKey(process.env.NEXT_APPWRITE_KEY!);

  return {
    get account() {
      return new Account(client);
    },
    get users() {
      return new Users(client);
    }
  };
};
