import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function Page() {
  return (
    <Card className="border-gray-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <CardTitle className="text-lg font-semibold text-gray-900">Account Created</CardTitle>
            <CardDescription className="text-gray-500">Check your email to confirm</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-gray-600">
          You&apos;ve successfully signed up. Please check your email and confirm
          your account before signing in.
        </p>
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
