import Image from "next/image";

// Sign-in and sign-up: the form beside a street photo on wide screens, the form alone on phones
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image
          src="/images/banners/bridge-rider.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover object-[55%_center]"
        />
      </div>
      <main className="flex-center p-6">{children}</main>
    </div>
  );
}
