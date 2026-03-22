"use client";

import { supabase } from "./supabase";

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: worker } = await supabase
    .from("workers")
    .select("*")
    .eq("auth_id", user.id)
    .single();

  return worker;
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}
