"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm text-steel-600">Hasło</span>
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          autoFocus
          className="mt-1 w-full rounded-md border border-steel-300 bg-white px-3 py-3 text-base"
        />
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={pending} className="w-full rounded-md bg-navy-900 py-3 font-semibold text-white disabled:opacity-60">
        {pending ? "Logowanie…" : "Zaloguj"}
      </button>
    </form>
  );
}
