import { BottomNavigation, Icon, useNavigate } from "zmp-ui";
import { useLocation } from "react-router-dom";
import { useStore } from "../store";

export default function Nav() {
  const { tr } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (pathname.startsWith("/success")) return null;
  const active = pathname.startsWith("/services") ? "/services" : pathname.startsWith("/booking") ? "/booking" : pathname.startsWith("/mine") ? "/mine" : "/";
  return (
    <BottomNavigation fixed activeKey={active} onChange={(k) => navigate(k)}>
      <BottomNavigation.Item key="/" label={tr.home} icon={<Icon icon="zi-home" />} />
      <BottomNavigation.Item key="/services" label={tr.services} icon={<Icon icon="zi-list-1" />} />
      <BottomNavigation.Item key="/booking" label={tr.book} icon={<Icon icon="zi-calendar" />} />
      <BottomNavigation.Item key="/mine" label={tr.mine} icon={<Icon icon="zi-user" />} />
    </BottomNavigation>
  );
}
