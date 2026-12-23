"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ClipboardIcon } from "lucide-react"
import { REGEXP_ONLY_DIGITS } from "input-otp"
import { toast } from "sonner"
import { Button } from "./ui/button"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "./ui/input-otp"
import { createClient } from "../../utils/supabase/client"

export const CODE_LENGTH = 4

export function CodeInput() {
  const router = useRouter()
  const [code, setCode] = useState("")
  const [codeInvalid, setCodeInvalid] = useState(false)

  async function handleCodeSubmit(submittedCode: string) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from("shares")
      .select("id")
      .eq("code", submittedCode)
      .maybeSingle()

    if (error || !data) {
      setCodeInvalid(true)
      toast.error("Invalid code", {
        description: "Check the code and try again.",
      })
      return
    }

    setCodeInvalid(false)
    router.push(`/${submittedCode}`)
  }

  function updateCode(nextCode: string) {
    const digits = nextCode.replace(/\D/g, "").slice(0, CODE_LENGTH)
    setCode(digits)
    setCodeInvalid(false)

    if (digits.length === CODE_LENGTH) {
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
    <div className="flex flex-col gap-2">
      <span>Enter the code from the person that is sending you files</span>

      <div className="flex w-full justify-center gap-2">
        <InputOTP
          maxLength={CODE_LENGTH}
          pattern={REGEXP_ONLY_DIGITS}
          value={code}
          onChange={updateCode}
          aria-invalid={codeInvalid}
        >
          <InputOTPGroup>
            {Array.from({ length: CODE_LENGTH }, (_, index) => (
              <InputOTPSlot
                key={index}
                index={index}
                aria-invalid={codeInvalid}
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <Button
          type="button"
          variant="outline"
          aria-label="Paste code from clipboard"
          onClick={pasteCode}
        >
          <ClipboardIcon />
        </Button>
      </div>
    </div>
  )
}
