import { CodeInput } from "@/components/code-input"
import { FileUploadField } from "@/components/file-upload-field"
import { ShareHistory } from "@/components/share-history"
import { getCodeLength } from "@/lib/code-length"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function Home() {
  const codeLength = getCodeLength()

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 sm:gap-10">
        <header className="flex flex-col items-center gap-2 text-center sm:gap-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            File Sharing
          </h1>
        </header>

        <div className="grid w-full gap-6 md:grid-cols-2 md:gap-8">
          {/* Share */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">
                Share files
              </CardTitle>
              <CardDescription>
                Upload one or more files to get a shareable code and link.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <FileUploadField className="flex-1" />
            </CardContent>
          </Card>

          {/* Receive */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">
                Receive files
              </CardTitle>
              <CardDescription>
                Enter the {codeLength}-digit code you were given to view the
                files.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-center py-2">
              <CodeInput codeLength={codeLength} />
            </CardContent>
          </Card>

          <ShareHistory />
        </div>
      </div>
    </main>
  )
}
