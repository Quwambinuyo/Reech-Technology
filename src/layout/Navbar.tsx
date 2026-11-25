import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import logo from "../assets/reech-single.png";
import { onToggleMobileSidebar } from "../redux/auth/authReducer";
import { fetchBusinessStatus } from "../redux/auth/authActions";

import { toast } from "react-toastify";
import VerifyBusinessDropdown from "../merchant/modal/VerifyBusinessDropdown";
import ProfileDropdown from "./ProfileDropdown";

const Navbar = () => {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();

  const { currentUser, businessStatus, businessStatusLoaded } = useAppSelector(
    (state) => state.auth,
  );

  const displayPath = pathname.split("/")[1].replace("-", " ");
  const userName = `${currentUser?.firstName || ""} ${currentUser?.lastName || ""}`;

  const isBusinessAdmin = currentUser?.roles?.includes("BusinessAdmin");

  useEffect(() => {
    if (isBusinessAdmin) {
      dispatch(fetchBusinessStatus());
    }
  }, [dispatch, isBusinessAdmin]);

  const isPending = !!(isBusinessAdmin && businessStatus === "Pending");
  const showVerification = !!(isBusinessAdmin && businessStatus === "Rejected");
  const showComplete = !!(
    isBusinessAdmin &&
    businessStatusLoaded &&
    !businessStatus
  );

  const handleVerificationClick = () => {
    toast.info(
      "Your account is currently under verification. We'll notify you once it's approved.",
    );
  };

  return (
    <nav className="fixed sm:h-[65px] md:h-[70px] lg:h-[75px] xl:h-[80px] w-full left-0 top-0 z-[1000] hidden md:flex max-w-[1655px] mx-auto bg-[#F0F1FE]">
      <div className="flex w-full items-center border-b border-[#00000014]">
        <div className="md:ml-[220px] lg:ml-[230px] xl:ml-[256px] flex gap-3 items-center justify-between w-full px-6">
          <div className="flex items-center gap-3 sm:w-2/5">
            <h4 className="text-xl lg:text-[22px] xl:text-2xl text-[#060606] capitalize font-medium whitespace-nowrap">
              {displayPath === "merchants" ? "manage merchants" : displayPath}
            </h4>

            {isPending && (
              <button
                onClick={handleVerificationClick}
                className="text-[13px] font-medium text-[#E67E22] whitespace-nowrap"
              >
                Pending Verification
              </button>
            )}

            {showComplete && (
              <VerifyBusinessDropdown
                isOpen={false}
                onClose={() => {}}
                firstName={currentUser?.firstName || ""}
                label="Complete Verification"
              />
            )}

            {showVerification && (
              <VerifyBusinessDropdown
                isOpen={false}
                onClose={() => {}}
                firstName={currentUser?.firstName || ""}
                label="Resubmit Verification"
              />
            )}
          </div>

          <div className="flex items-center gap-3 xl:gap-4 sm:w-3/5">
            <input
              type="text"
              placeholder="Search for anything..."
              className="placeholder:text-[#06060666] bg-white pl-8 pr-3 lg:pr-4 py-2.5 rounded-[30px] text-[15px] outline-0 focus:border focus:border-[#00000014] w-3/4 xl:w-full h-[46px] lg:h-[47px] xl:h-[48px]"
            />

            <ProfileDropdown
              userName={userName}
              userAvatar={currentUser?.avatar}
            />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

export const MobileNavbar = () => {
  const dispatch = useAppDispatch();
  const { toggleMobileSidebar, currentUser, businessStatus, businessStatusLoaded } =
    useAppSelector((state) => state.auth);

  const isBusinessAdmin = currentUser?.roles?.includes("BusinessAdmin");

  const isPending = !!(isBusinessAdmin && businessStatus === "Pending");
  const showVerification = !!(isBusinessAdmin && businessStatus === "Rejected");
  const showComplete = !!(
    isBusinessAdmin &&
    businessStatusLoaded &&
    !businessStatus
  );

  const handleVerificationClick = () => {
    toast.info(
      "Your account is currently under verification. We'll notify you once it's approved.",
    );
  };

  return (
    <nav className="fixed bg-white px-4 sm:px-8 md:hidden top-0 left-0 z-10 w-full h-[60px] sm:h-[63px] flex items-center">
      <div className="flex-between w-full">
        <Link
          to=""
          className="inline-flex items-center justify-center gap-1 rounded-[20px] h-[50px] w-[100px]"
        >
          <img src={logo} alt="logo" className="w-[32px]" />
          <span className="font-poppins text-lg font-medium text-[#000000]">
            reech
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {isPending && (
            <button
              onClick={handleVerificationClick}
              className="text-[12px] font-medium text-[#E67E22] whitespace-nowrap"
            >
              Pending Verification
            </button>
          )}

          {showComplete && (
            <VerifyBusinessDropdown
              isMobile={true}
              isOpen={false}
              onClose={() => {}}
              firstName={currentUser?.firstName || ""}
              label="Complete Verification"
            />
          )}

          {showVerification && (
            <VerifyBusinessDropdown
              isMobile={true}
              isOpen={false}
              onClose={() => {}}
              firstName={currentUser?.firstName || ""}
              label="Resubmit Verification"
            />
          )}

          <button
            className="relative w-8 z-[3009] h-8 flex flex-col justify-center items-center gap-[6px] text-primary-purple"
            onClick={() => dispatch(onToggleMobileSidebar())}
          >
            <span
              className={`block h-[2.5px] w-7 bg-primary-purple rounded-full transition-transform duration-300 ${
                toggleMobileSidebar ? "translate-y-[8.5px] rotate-45" : ""
              }`}
            />
            <span
              className={`block h-[2.5px] w-7 bg-primary-purple rounded-full transition-opacity duration-300 ${
                toggleMobileSidebar ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`block h-[2.5px] w-7 bg-primary-purple rounded-full transition-transform duration-300 ${
                toggleMobileSidebar ? "-translate-y-[8.5px] -rotate-45" : ""
              }`}
            />
          </button>
        </div>
      </div>
    </nav>
  );
};