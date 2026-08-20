import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Grain } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { LoginForm } from "@/components/auth/LoginForm";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const user = await currentUser();
  if (user) redirect(next && next.startsWith("/") ? next : "/dashboard");

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <div className="shell" style={{ maxWidth: 470, padding: "150px 0 110px" }}>
          <LoginForm next={next} initialError={error} />
        </div>
      </main>
    </>
  );
}
