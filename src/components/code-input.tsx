"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ClipboardIcon } from "lucide-react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { toast } from "sonner"
import { Button } from "./ui/button"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "./ui/input-otp"
import { saveShareHistory } from "@/lib/share-history"
import { verifyShareCode } from "@/lib/share-actions"

type CodeInputProps = {
  codeLength: number
}

export function CodeInput({ codeLength }: CodeInputProps) {
  const router = useRouter()
  const [code, setCode] = useState("")
  const [codeInvalid, setCodeInvalid] = useState(false)

  async function handleCodeSubmit(submittedCode: string) {
    let valid = false

    try {
      valid = await verifyShareCode(submittedCode)
    } catch (error) {
      console.error("Could not validate share code", error)
      toast.error("Could not check code", {
        description: "Please try again.",
      })
      return
    }

    if (!valid) {
      setCodeInvalid(true)
      toast.error("Invalid code", {
        description: "Check the code and try again.",
      })
      return
    }

    setCodeInvalid(false)
    saveShareHistory(submittedCode, "received")
    router.push(`/${submittedCode}`)
  }

  function updateCode(nextCode: string) {
    const digits = nextCode.replace(/\D/g, "").slice(0, codeLength)
    setCode(digits)
    setCodeInvalid(false)

    if (digits.length === codeLength) {
      handleCodeSubmit(digits)
    }
  }

  async function pasteCode() {
    try {
      const text = await navigator.clipboard.readText()
      updateCode(text)
    } catch (error) {
      console.error("Could not read clipboard", error)
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center py-2">
      <div className="flex w-full flex-wrap items-center justify-center gap-2 sm:gap-3">
        <div
          className="min-w-0 [--otp-slot-size:2.75rem] sm:[--otp-slot-size:3rem]"
          style={{
            width: `min(100%, calc(${codeLength} * var(--otp-slot-size)))`,
          }}
        >
          <InputOTP
            containerClassName="w-full"
            maxLength={codeLength}
            pattern={REGEXP_ONLY_DIGITS}
            value={code}
            onChange={updateCode}
            aria-invalid={codeInvalid}
          >
            <InputOTPGroup className="w-full">
              {Array.from({ length: codeLength }, (_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  aria-invalid={codeInvalid}
                  className="h-[var(--otp-slot-size)] min-w-0 flex-1 text-base font-medium sm:text-lg"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 sm:size-12"
          aria-label="Paste code from clipboard"
          onClick={pasteCode}
        >
          <ClipboardIcon />
        </Button>
      </div>
    </div>
  )
}
