import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="mb-6 text-2xl font-extrabold text-navy-900">Panel ogłoszeń</h1>
      <LoginForm />
    </main>
  );
}
