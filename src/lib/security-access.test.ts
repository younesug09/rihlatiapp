import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";

// Opt-in live regression tests; credentials stay in the test environment.
const enabled = !!process.env["SECURITY_TEST_PASSWORD"];
describe.skipIf(!enabled)("selected Cloud read protections", () => {
  const url = process.env["VITE_SUPABASE_URL"]!;
  const key = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"]!;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const owner = createClient(url, key, options);
  const other = createClient(url, key, options);
  const anonymous = createClient(url, key, options);
  let ownerId = "";
  let otherId = "";
  let reviewId = "";
  let postId = "";
  let path = "";

  beforeAll(async () => {
    const password = process.env["SECURITY_TEST_PASSWORD"]!;
    const first = await owner.auth.signInWithPassword({ email: "demo.traveler@rihlaty.app", password });
    const second = await other.auth.signInWithPassword({ email: "demo.agency@rihlaty.app", password });
    expect(first.error).toBeNull();
    expect(second.error).toBeNull();
    ownerId = first.data.user!.id;
    otherId = second.data.user!.id;
  });

  afterAll(async () => {
    if (postId) await owner.from("community_posts").delete().eq("id", postId);
    if (path) await owner.storage.from("community").remove([path]);
    if (reviewId) await owner.from("reviews").delete().eq("id", reviewId);
    await owner.auth.signOut();
    await other.auth.signOut();
  });

  it("keeps profiles private while allowing the owner to read", async () => {
    const own = await owner.from("profiles").select("id,phone").eq("id", ownerId);
    expect(own.error).toBeNull();
    expect(own.data).toHaveLength(1);
    const foreign = await other.from("profiles").select("id,phone").eq("id", ownerId);
    expect(foreign.error).toBeNull();
    expect(foreign.data).toEqual([]);
    const publicRead = await anonymous.from("profiles").select("id,phone");
    expect(publicRead.data ?? []).toEqual([]);
  });

  it("protects review identifiers but preserves public testimonial content", async () => {
    const created = await owner.from("reviews").insert({ user_id: ownerId, rating: 4, comment: "Security regression fixture" }).select("id").single();
    expect(created.error).toBeNull();
    reviewId = created.data!.id;
    const foreign = await other.from("reviews").select("*").eq("id", reviewId);
    expect(foreign.error).toBeNull();
    expect(foreign.data).toEqual([]);
    const publicRows = await anonymous.from("reviews").select("*").eq("id", reviewId);
    expect(publicRows.data ?? []).toEqual([]);
    const safe = await anonymous.from("public_review_summaries").select("*").eq("id", reviewId).single();
    expect(safe.error).toBeNull();
    expect(safe.data?.comment).toBe("Security regression fixture");
    expect(Object.keys(safe.data!).sort()).toEqual(["comment", "created_at", "id", "rating"]);
  });

  it("blocks other accounts from orphan and pending community images", async () => {
    path = `${ownerId}/security-test-${crypto.randomUUID()}.png`;
    const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64");
    const uploaded = await owner.storage.from("community").upload(path, image, { contentType: "image/png" });
    expect(uploaded.error).toBeNull();
    const own = await owner.storage.from("community").download(path);
    expect(own.error).toBeNull();
    const orphan = await other.storage.from("community").download(path);
    expect(orphan.error).not.toBeNull();
    const post = await owner.from("community_posts").insert({ user_id: ownerId, caption: "Security regression fixture", image_url: path, status: "pending" }).select("id").single();
    expect(post.error).toBeNull();
    postId = post.data!.id;
    expect(otherId).not.toBe(ownerId);
    const pending = await other.storage.from("community").createSignedUrl(path, 60);
    expect(pending.error).not.toBeNull();
  });
});