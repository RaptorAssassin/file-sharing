"use client"

import { CodeInput } from "@/components/code-input"
import { FileUploadField } from "@/components/file-upload-field"

export default function Home() {
  return (
    <main className="flex h-full w-full flex-col">
      <div className="flex w-full flex-col md:flex-row">
        {/* Share */}
        <div className="flex w-full flex-col gap-4 p-4">
          <span className="text-center">Share Files</span>
          <FileUploadField />
        </div>

        {/* Receive */}
        <div className="flex w-full flex-col gap-4 p-4">
          <span className="text-center">Receive Files</span>
          <CodeInput />
        </div>
      </div>
    </main>
  )
}
