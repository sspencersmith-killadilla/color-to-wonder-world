import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Called hourly by a managed schedule; deletes all scans once closing time passes each day.
export const Route = createFileRoute("/api/public/nightly-cleanup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { runCleanupIfDue } = await import("@/lib/world.server");
        return Response.json(await runCleanupIfDue());
      },
    },
  },
});
