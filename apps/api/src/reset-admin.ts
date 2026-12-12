import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = "davidcryto214@gmail.com";
const newPassword = process.argv[2];

async function main() {
    if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
    if (!newPassword || newPassword.length < 8) throw new Error("Pass a new password (8+ chars) as the argument");

    const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

    const { data, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (listError) throw listError;

    const user = data.users.find((u) => u.email?.toLowerCase() === email);
    if (!user) throw new Error(`No user found with email ${email}`);

    const { error } = await supabase.auth.admin.updateUserById(user.id, { password: newPassword });
    if (error) throw error;

    console.log("Password updated for", email);
}

main().catch((e) => {
    console.error("Failed:", e.message ?? e);
    process.exit(1);
});