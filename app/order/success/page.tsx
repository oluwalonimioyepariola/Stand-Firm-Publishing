import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getConfirmationOrder } from "@/lib/orders";

// Preserve confirmation links from orders placed before the Mixam switch.
export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; order_id?: string }>;
}) {
  const { session_id: sessionId, order_id: orderId } = await searchParams;
  const session = await auth();
  const order = session?.user?.id && (orderId || sessionId)
    ? await getConfirmationOrder({ userId: session.user.id, orderId, sessionId })
    : null;
  redirect(order ? `/orders/${order.id}` : "/orders");
}
