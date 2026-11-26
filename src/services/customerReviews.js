import { supabase } from "@/supabase-client";

const table = "storefront_customer_reviews";

export async function submitCustomerReview(review) {
  const { error } = await supabase.from(table).insert([review]);
  if (error) throw error;
  return true;
}

export async function fetchCustomerReviews() {
  const { data, error } = await supabase
    .from(table)
    .select("id,offering_id,order_number,customer_name,rating,review,status,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function updateCustomerReviewStatus(id, status) {
  const { error } = await supabase.from(table).update({ status }).eq("id", id);
  if (error) throw error;
}

export async function fetchApprovedCustomerReviews() {
  const { data, error } = await supabase
    .from("storefront_customer_reviews_public")
    .select("id,offering_id,customer_name,rating,review")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}
