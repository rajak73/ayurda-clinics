import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ContactButtons from "./ContactButtons";

function UserLayout() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-white text-gray-800">
      <Navbar />
      <div className="flex-grow">
        <Outlet />
      </div>
      <Footer />
      <ContactButtons />
    </div>
  );
}

export default UserLayout;
