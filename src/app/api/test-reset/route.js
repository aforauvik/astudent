import {createClient} from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Use service role key for admin operations
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function GET() {
	try {
		console.log("🧪 Testing daily task reset functionality...");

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
		const results = [];

		// Process each user
		for (const user of userSettings) {
			try {
				const userTimezone = user.timezone || "UTC";

				// Get current date in user's timezone
				const userDate = new Date(
					now.toLocaleString("en-US", {timeZone: userTimezone})
				);
				const todayString = userDate.toISOString().split("T")[0]; // YYYY-MM-DD format

				const result = {
					userId: user.user_id,
					timezone: userTimezone,
					lastResetDate: user.last_reset_date,
					currentDate: todayString,
					needsReset:
						!user.last_reset_date || user.last_reset_date !== todayString,
					resetPerformed: false,
				};

				// Check if we need to reset (new day in user's timezone)
				if (result.needsReset) {
					console.log(
						`🔄 Would reset tasks for user ${user.user_id} (timezone: ${userTimezone})`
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
						result.error = resetError.message;
					} else {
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
							result.error = updateError.message;
						} else {
							result.resetPerformed = true;
							resetCount++;
							console.log(
								`✅ Successfully reset tasks for user ${user.user_id}`
							);
						}
					}
				} else {
					console.log(
						`ℹ️ No reset needed for user ${user.user_id} (last reset: ${user.last_reset_date})`
					);
				}

				results.push(result);
			} catch (userError) {
				console.error(`❌ Error processing user ${user.user_id}:`, userError);
				results.push({
					userId: user.user_id,
					error: userError.message,
					resetPerformed: false,
				});
				continue;
			}
		}

		console.log(`🎉 Test completed! Reset tasks for ${resetCount} users`);

		return Response.json({
			message: "Daily task reset test completed",
			resetCount,
			processedUsers: userSettings.length,
			results,
			timestamp: new Date().toISOString(),
		});
	} catch (error) {
		console.error("❌ Test failed:", error);
		return Response.json({error: "Test failed"}, {status: 500});
	}
}
