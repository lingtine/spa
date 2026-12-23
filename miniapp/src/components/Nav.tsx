import { BottomNavigation, Icon, useNavigate } from "zmp-ui";
import { useLocation } from "react-router-dom";
import { useStore } from "../store";

/** Four tabs; the booking wizard and the result screen are focused flows without the tab bar. */
export default function Nav() {
  const { tr } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (pathname.startsWith("/success") || pathname.startsWith("/booking") || pathname === "/profile/edit") return null;
  const active = pathname.startsWith("/services") ? "/services" : pathname.startsWith("/mine") ? "/mine" : pathname.startsWith("/profile") || pathname.startsWith("/policy") || pathname.startsWith("/courses") ? "/profile" : "/";
  return (
    <BottomNavigation fixed activeKey={active} onChange={(k) => navigate(k)}>
      <BottomNavigation.Item key="/" label={tr.home} icon={<Icon icon="zi-home" />} />
      <BottomNavigation.Item key="/services" label={tr.services} icon={<Icon icon="zi-list-1" />} />
      <BottomNavigation.Item key="/mine" label={tr.mine} icon={<Icon icon="zi-calendar" />} />
      <BottomNavigation.Item key="/profile" label={tr.profile} icon={<Icon icon="zi-user" />} />
    </BottomNavigation>
  );
}
