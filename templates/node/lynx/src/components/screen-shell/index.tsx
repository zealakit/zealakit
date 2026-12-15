import type { ReactNode } from "@lynx-js/react";

import "./screen-shell.css";

type ScreenShellProps = {
  children: ReactNode;
};

export function ScreenShell({ children }: ScreenShellProps) {
  return (
    <scroll-view className="screen-shell" scroll-orientation="vertical">
      <view className="screen-shell__content">{children}</view>
    </scroll-view>
  );
}
