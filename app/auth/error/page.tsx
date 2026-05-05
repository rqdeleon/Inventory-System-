import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { XCircle } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

async function ErrorContent({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>;
}) {
  const params = await searchParams;

  return (
    <p className="text-sm text-gray-600">
      {params?.error ?? "An unspecified error occurred."}
    </p>
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>;
}) {
  return (
    <Card className="border-gray-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-red-50 rounded-lg flex items-center justify-center">
            <XCircle className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <CardTitle className="text-lg font-semibold text-gray-900">Something went wrong</CardTitle>
            <CardDescription className="text-gray-500">Authentication error</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Suspense fallback={<p className="text-sm text-gray-600">Loading...</p>}>
          <ErrorContent searchParams={searchParams} />
        </Suspense>
        <Link
          href="/auth/login"
          className="text-sm text-blue-600 hover:underline underline-offset-4 font-medium"
        >
          Back to sign in
        </Link>
      </CardContent>
    </Card>
  );
}
