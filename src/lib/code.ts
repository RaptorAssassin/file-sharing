import { useRouter } from "next/router"

export function handleCodeSubmit(code: string) {
  console.log("Code submitted:", code)

  // TODO: Validate the 4-digit code here.

  const router = useRouter()
  router.push(`/${code}`)
}
