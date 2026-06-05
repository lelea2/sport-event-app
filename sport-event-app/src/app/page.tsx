import RegistrationPage from "./registration-page";
import { getRegistrationPageData } from "@/lib/db";

export const runtime = "nodejs";

export default function Home() {
  const registrationData = getRegistrationPageData();

  return <RegistrationPage {...registrationData} />;
}
