import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
const enabled = Boolean(process.env["SECURITY_TEST_PASSWORD"]);
describe.skipIf(!enabled)("live booking protections", () => {
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const user = createClient(process.env["VITE_SUPABASE_URL"]!, process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]!, options);
  const anonymous = createClient(process.env["VITE_SUPABASE_URL"]!, process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]!, options);
  let id = "";
  beforeAll(async () => {
    const result = await user.auth.signInWithPassword({ email: "demo.traveler@rihlaty.app", password: process.env["SECURITY_TEST_PASSWORD"]! });
    expect(result.error).toBeNull(); id = result.data.user!.id;
  });
  afterAll(async () => { await user.auth.signOut(); });
  it("denies admin booking totals to non-admins and anonymous callers", async () => {
    expect((await user.rpc("admin_booking_summary")).error).not.toBeNull();
    expect((await anonymous.rpc("admin_booking_summary")).error).not.toBeNull();
  });
  it("keeps receipt status scoped to its customer", async () => {
    const result = await user.from("booking_receipt_logs").select("user_id,status");
    expect(result.error).toBeNull();
    expect((result.data ?? []).every(row => row.user_id === id)).toBe(true);
    const publicRead = await anonymous.from("booking_receipt_logs").select("*");
    expect(publicRead.data ?? []).toEqual([]);
  });
});
