// app/(auth)/layout.tsx - Auth layout for login/signup pages
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 px-4 py-12">
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
