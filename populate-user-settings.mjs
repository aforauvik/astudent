// Script to populate user_settings table for existing users
// Run this after the database migration

import {createClient} from "@supabase/supabase-js";
import {config} from "dotenv";

// Load environment variables from .env.local
config({path: ".env.local"});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
	console.error(
		"❌ NEXT_PUBLIC_SUPABASE_URL not found in environment variables"
	);
	console.log("Please check your .env.local file");
	process.exit(1);
}

if (!supabaseServiceKey) {
	console.error(
		"❌ SUPABASE_SERVICE_ROLE_KEY not found in environment variables"
	);
	console.log("Please add SUPABASE_SERVICE_ROLE_KEY to your .env.local file");
	process.exit(1);
}

// Use service role key for admin operations
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function populateUserSettings() {
	console.log("🔄 Starting user settings population...");

	try {
		// Get all users from auth.users
		const {data: users, error: usersError} =
			await supabase.auth.admin.listUsers();

		if (usersError) {
			console.error("❌ Error fetching users:", usersError);
			return;
		}

		if (!users || users.users.length === 0) {
			console.log("ℹ️ No users found in auth.users");
			return;
		}

		console.log(`📊 Found ${users.users.length} users`);

		let createdCount = 0;
		let skippedCount = 0;

		// Process each user
		for (const user of users.users) {
			try {
				// Check if user settings already exist
				const {data: existingSettings} = await supabase
					.from("user_settings")
					.select("user_id")
					.eq("user_id", user.id)
					.single();

				if (existingSettings) {
					console.log(`⏭️ Skipping user ${user.id} - settings already exist`);
					skippedCount++;
					continue;
				}

				// Get user's timezone from metadata or default to UTC
				const userTimezone = user.user_metadata?.timezone || "UTC";

				// Generate a UUID for the id field
				const {v4: uuidv4} = await import("uuid");

				// Create user settings
				const {error: createError} = await supabase
					.from("user_settings")
					.insert([
						{
							id: uuidv4(),
							user_id: user.id,
							timezone: userTimezone,
							last_reset_date: null, // Will be set on first reset
						},
					]);

				if (createError) {
					console.error(
						`❌ Error creating settings for user ${user.id}:`,
						createError
					);
					continue;
				}

				createdCount++;
				console.log(
					`✅ Created settings for user ${user.id} (timezone: ${userTimezone})`
				);
			} catch (userError) {
				console.error(`❌ Error processing user ${user.id}:`, userError);
				continue;
			}
		}

		console.log(`🎉 Population completed!`);
		console.log(`✅ Created: ${createdCount} user settings`);
		console.log(`⏭️ Skipped: ${skippedCount} existing settings`);
		console.log(`📊 Total users: ${users.users.length}`);

		// Test the population by fetching user settings
		console.log("\n🧪 Testing user settings fetch...");
		const {data: testSettings, error: testError} = await supabase
			.from("user_settings")
			.select("user_id, timezone, last_reset_date")
			.limit(5);

		if (testError) {
			console.error("❌ Error testing user settings:", testError);
		} else {
			console.log("✅ User settings fetch successful!");
			console.log("Sample settings:", testSettings);
		}
	} catch (error) {
		console.error("❌ Population failed:", error);
	}
}

populateUserSettings();
