import { Suspense } from "react";
import { TestCheckout } from "./test-checkout";

export const dynamic = "force-dynamic";

export default function TestCheckoutPage() {
  return (
    <Suspense fallback={<p>Carregando checkout de teste…</p>}>
      <TestCheckout />
    </Suspense>
  );
}
