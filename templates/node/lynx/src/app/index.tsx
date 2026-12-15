import { LocaleProvider } from "@/configs/i18n";
import { AppNavigator } from "./navigation";

import "../styles/globals.css";

export default function App() {
  return (
    <LocaleProvider>
      <view className="app-root">
        <AppNavigator />
      </view>
    </LocaleProvider>
  );
}
