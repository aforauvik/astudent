import {createClient} from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Use service role key for admin operations
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function GET() {
	try {
		console.log("🔄 Starting daily task reset cron job...");

		// Get all users with their settings
		const {data: userSettings, error: settingsError} = await supabase
			.from("user_settings")
			.select("user_id, timezone, last_reset_date");

		if (settingsError) {
			console.error("❌ Error fetching user settings:", settingsError);
			return Response.json(
				{error: "Failed to fetch user settings"},
				{status: 500}
			);
		}

		if (!userSettings || userSettings.length === 0) {
			console.log("ℹ️ No users found with settings");
			return Response.json({message: "No users found", resetCount: 0});
		}

		let resetCount = 0;
		const now = new Date();

		// Process each user
		for (const user of userSettings) {
			try {
				const userTimezone = user.timezone || "UTC";

				// Get current date in user's timezone
				const userDate = new Date(
					now.toLocaleString("en-US", {timeZone: userTimezone})
				);
				const todayString = userDate.toISOString().split("T")[0]; // YYYY-MM-DD format

				// Check if we need to reset (new day in user's timezone)
				if (!user.last_reset_date || user.last_reset_date !== todayString) {
					console.log(
						`🔄 Resetting tasks for user ${user.user_id} (timezone: ${userTimezone})`
					);

					// Reset all Daily tasks to unchecked
					const {error: resetError} = await supabase
						.from("tasks")
						.update({done: false})
						.eq("user_id", user.user_id)
						.eq("day_of_week", "Daily");

					if (resetError) {
						console.error(
							`❌ Error resetting tasks for user ${user.user_id}:`,
							resetError
						);
						continue;
					}

					// Update last reset date
					const {error: updateError} = await supabase
						.from("user_settings")
						.update({
							last_reset_date: todayString,
							updated_at: new Date().toISOString(),
						})
						.eq("user_id", user.user_id);

					if (updateError) {
						console.error(
							`❌ Error updating reset date for user ${user.user_id}:`,
							updateError
						);
						continue;
					}

					// Also update user metadata as backup
					await supabase.auth.admin.updateUserById(user.user_id, {
						user_metadata: {
							last_reset_date: todayString,
							timezone: userTimezone,
						},
					});

					resetCount++;
					console.log(`✅ Successfully reset tasks for user ${user.user_id}`);
				} else {
					console.log(
						`ℹ️ No reset needed for user ${user.user_id} (last reset: ${user.last_reset_date})`
					);
				}
			} catch (userError) {
				console.error(`❌ Error processing user ${user.user_id}:`, userError);
				continue;
			}
		}

		console.log(`🎉 Cron job completed! Reset tasks for ${resetCount} users`);

		return Response.json({
			message: "Daily task reset completed",
			resetCount,
			processedUsers: userSettings.length,
			timestamp: new Date().toISOString(),
		});
	} catch (error) {
		console.error("❌ Cron job failed:", error);
		return Response.json({error: "Cron job failed"}, {status: 500});
	}
}

// Also handle POST requests (some cron services use POST)
export async function POST() {
	return GET();
}
