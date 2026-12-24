"use client"

import { HomeIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"

export function HomeButton() {
  function goHome() {
    // Do a full navigation so stale router state can't send us back.
    window.location.replace("/")
  }

  return (
    <button
      type="button"
      onClick={goHome}
      className={buttonVariants({
        variant: "ghost",
        size: "sm",
        className: "-ml-2",
      })}
    >
      <HomeIcon />
      Home
    </button>
  )
}
