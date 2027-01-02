import { useQuery } from "@tanstack/react-query";
import { Code2 } from "lucide-react";
import { ProfileSettingsTwo } from "@/constants";
import { API_ACCESS_KEY, getApiAccess } from "@/services/ApiAccessService";
import { ProfileMenuGrid } from "./profile-menu-grid";

const ProfileSettingsMenu = () => {
  // API Integrations is only for accounts MaxiLotto has switched API access on for
  const { data: apiAccess } = useQuery({
    queryKey: API_ACCESS_KEY,
    queryFn: getApiAccess,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  const items =
    apiAccess?.status === "active"
      ? [...ProfileSettingsTwo, { label: "API Integrations", route: "/api-integrations", icon: Code2 }]
      : ProfileSettingsTwo;
  return <ProfileMenuGrid items={items} />;
};

export default ProfileSettingsMenu;
