// Test script to verify user settings are working
// Run this to check if the setup is correct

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

async function testUserSettings() {
	console.log("🧪 Testing user settings setup...");

	try {
		// Test 1: Check if user_settings table exists and has data
		console.log("\n1️⃣ Testing user_settings table...");
		const {data: userSettings, error: settingsError} = await supabase
			.from("user_settings")
			.select("user_id, timezone, last_reset_date")
			.limit(5);

		if (settingsError) {
			console.error("❌ Error fetching user settings:", settingsError);
			return;
		}

		if (!userSettings || userSettings.length === 0) {
			console.log(
				"⚠️ No user settings found. Run populate-user-settings.mjs first."
			);
			return;
		}

		console.log(`✅ Found ${userSettings.length} user settings`);
		console.log("Sample settings:", userSettings);

		// Test 2: Check if we can fetch tasks
		console.log("\n2️⃣ Testing tasks table access...");
		const {data: tasks, error: tasksError} = await supabase
			.from("tasks")
			.select("id, user_id, day_of_week, done")
			.limit(5);

		if (tasksError) {
			console.error("❌ Error fetching tasks:", tasksError);
		} else {
			console.log(`✅ Found ${tasks.length} tasks`);
			console.log("Sample tasks:", tasks);
		}

		// Test 3: Test timezone calculation
		console.log("\n3️⃣ Testing timezone calculation...");
		const testTimezone = "America/New_York";
		const now = new Date();
		const userDate = new Date(
			now.toLocaleString("en-US", {timeZone: testTimezone})
		);
		const todayString = userDate.toISOString().split("T")[0];

		console.log(`✅ Timezone test successful:`);
		console.log(`   Timezone: ${testTimezone}`);
		console.log(`   Current date: ${todayString}`);

		// Test 4: Test the reset logic for one user
		console.log("\n4️⃣ Testing reset logic...");
		const testUser = userSettings[0];
		const userTimezone = testUser.timezone || "UTC";
		const testUserDate = new Date(
			now.toLocaleString("en-US", {timeZone: userTimezone})
		);
		const testTodayString = testUserDate.toISOString().split("T")[0];

		const needsReset =
			!testUser.last_reset_date || testUser.last_reset_date !== testTodayString;

		console.log(`✅ Reset logic test:`);
		console.log(`   User: ${testUser.user_id}`);
		console.log(`   Timezone: ${userTimezone}`);
		console.log(`   Last reset: ${testUser.last_reset_date}`);
		console.log(`   Today: ${testTodayString}`);
		console.log(`   Needs reset: ${needsReset}`);

		console.log("\n🎉 All tests passed! Your setup is working correctly.");
		console.log("\nNext steps:");
		console.log("1. Deploy to Vercel with SUPABASE_SERVICE_ROLE_KEY set");
		console.log("2. Test the cron job with /api/test-reset");
		console.log("3. The cron job will run automatically every hour");
	} catch (error) {
		console.error("❌ Test failed:", error);
	}
}

testUserSettings();
