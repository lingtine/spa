import { App as ZApp, ZMPRouter, AnimationRoutes, SnackbarProvider } from "zmp-ui";
import { Route } from "react-router-dom";
import { StoreProvider } from "../store";
import Home from "../pages/Home";
import Services from "../pages/Services";
import ServiceDetail from "../pages/ServiceDetail";
import Booking from "../pages/Booking";
import Success from "../pages/Success";
import MyBookings from "../pages/MyBookings";
import Nav from "./Nav";
import { IS_PREVIEW } from "../preview";

export default function App() {
  return (
    <ZApp theme="light">
      <StoreProvider>
        <SnackbarProvider>
          <ZMPRouter>
            <AnimationRoutes>
              <Route path="/" element={<Home />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/:slug" element={<ServiceDetail />} />
              <Route path="/booking" element={<Booking />} />
              <Route path="/success/:code" element={<Success />} />
              <Route path="/mine" element={<MyBookings />} />
            </AnimationRoutes>
            <Nav />
            {IS_PREVIEW && <div className="preview-badge" role="status">Bản xem trước · không tạo lịch thật</div>}
          </ZMPRouter>
        </SnackbarProvider>
      </StoreProvider>
    </ZApp>
  );
}
