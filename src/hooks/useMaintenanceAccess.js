import { useOsuAuth } from "@/lib/osuAuth";
import { useSiteSettings } from "@/lib/siteSettings";

// Who still sees the full site while maintenance is on:
//  - admins, confirmed by the server for the current osu! login (stored flags never count)
//  - the preview guest, which only exists inside the Base44 preview
// `pending` = a real login whose role the server has not confirmed yet.
export default function useMaintenanceAccess() {
  const { session, isGuest, verifiedRoles } = useOsuAuth();
  const { maintenance } = useSiteSettings();
  const verified = !!session && !isGuest && verifiedRoles?.osuUserId === session.osu_user_id;
  const isAdmin = verified && verifiedRoles.roles.includes("admin");
  return {
    maintenance,
    bypass: maintenance && (isGuest || isAdmin),
    pending: maintenance && !!session && !isGuest && !verified,
  };
}