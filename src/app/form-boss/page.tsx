import type { Metadata } from "next";

import { FormBoss } from "@/components/form-boss/form-boss";

export const metadata: Metadata = {
  title: "Form Boss",
  description:
    "Fight a sign-up form that rewrites its own rules. Submit valid fields to hit back before the validation errors take your last heart.",
};

export default function FormBossPage() {
  return <FormBoss />;
}
