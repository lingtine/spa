import { App as ZApp, ZMPRouter, AnimationRoutes, SnackbarProvider } from "zmp-ui";
import { useEffect } from "react";
import { Route, useNavigate } from "react-router-dom";
import { StoreProvider } from "../store";
import Home from "../pages/Home";
import Services from "../pages/Services";
import ServiceDetail from "../pages/ServiceDetail";
import Booking from "../pages/Booking";
import Success from "../pages/Success";
import MyBookings from "../pages/MyBookings";
import Profile from "../pages/Profile";
import ProfileEdit from "../pages/ProfileEdit";
import Policy from "../pages/Policy";
import Courses from "../pages/Courses";
import Nav from "./Nav";
import { IS_PREVIEW } from "../preview";
import { IN_ZALO } from "../zalo";

// A production build forces the router basename to /zapps/<APP_ID> (the Zalo path), so
// outside Zalo (the admin web preview) no route matches and the page is blank. There we
// use ZMPRouter's memory router and open the screen named by the URL (/services, /booking…).
const WEB_BUILD = import.meta.env.PROD && !IN_ZALO;

function OpenUrlScreen() {
  const navigate = useNavigate();
  useEffect(() => {
    const { pathname, search } = window.location;
    if (pathname !== "/" || search) navigate(`${pathname}${search}`, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function App() {
  return (
    <ZApp theme="light">
      <StoreProvider>
        <SnackbarProvider>
          <ZMPRouter memoryRouter={WEB_BUILD}>
            {WEB_BUILD && <OpenUrlScreen />}
            <AnimationRoutes>
              <Route path="/" element={<Home />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/:slug" element={<ServiceDetail />} />
              <Route path="/booking" element={<Booking />} />
              <Route path="/success/:code" element={<Success />} />
              <Route path="/mine" element={<MyBookings />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/profile/edit" element={<ProfileEdit />} />
              <Route path="/policy/:kind" element={<Policy />} />
              <Route path="/courses" element={<Courses />} />
            </AnimationRoutes>
            <Nav />
            {IS_PREVIEW && <div className="preview-badge" role="status" title="Bản xem trước · không tạo lịch thật">Xem trước</div>}
          </ZMPRouter>
        </SnackbarProvider>
      </StoreProvider>
    </ZApp>
  );
}
