"use client";

import { Button } from "@/components/ui/button";
import type { ComponentProps } from "react";

type ConfirmSubmitButtonProps = ComponentProps<typeof Button> & {
  message: string;
};

// A plain submit button with one question first. The form still posts to a
// Server Action, so the database policy stays the real guard.
export function ConfirmSubmitButton({
  message,
  onClick,
  ...props
}: ConfirmSubmitButtonProps) {
  return (
    <Button
      type="submit"
      {...props}
      onClick={(event) => {
        onClick?.(event);

        if (event.defaultPrevented) {
          return;
        }

        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
    />
  );
}
