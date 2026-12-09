import { Chat } from "@/components/chat";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { betaContext, betaEnabled, BETA_COOKIE } from "@/lib/beta-access";
import { requirePilotOpen } from "@/lib/beta-policy";
import { updateBeta } from "@/lib/beta-store";
export const dynamic = "force-dynamic";

export default async function Page() {
  const pilot = betaEnabled();
  if (pilot) {
    try {
      const { config, participant, store } = betaContext((await cookies()).get(BETA_COOKIE)?.value);
      await updateBeta(store, config.campaign, state => requirePilotOpen(state, participant, Date.now()));
    } catch { redirect("/beta"); }
  }
  return <Chat pilot={pilot} />;
}

