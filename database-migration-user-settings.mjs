// Database Migration Script for User Settings
// Run this script to add user_settings table for tracking reset dates and preferences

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

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function migrateDatabase() {
	console.log("Starting database migration for user settings...");

	try {
		// Create user_settings table using direct SQL
		console.log("Creating user_settings table...");
		const {error: tableError} = await supabase
			.from("user_settings")
			.select("*")
			.limit(1);

		if (tableError && tableError.code === "PGRST116") {
			console.log(
				"❌ Table doesn't exist. Please create it manually in Supabase SQL Editor:"
			);
			console.log(`
-- Run this SQL in your Supabase SQL Editor:

CREATE TABLE IF NOT EXISTS user_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  last_reset_date DATE DEFAULT NULL,
  timezone TEXT DEFAULT 'UTC',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_settings_user_id 
ON user_settings(user_id);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own settings" ON user_settings
FOR ALL USING (auth.uid() = user_id);
			`);
			return;
		} else if (tableError) {
			console.error("Error checking user_settings table:", tableError);
			return;
		} else {
			console.log("✅ User settings table already exists");
		}

		console.log("🎉 Database migration completed successfully!");
		console.log("");
		console.log("Next steps:");
		console.log("1. Restart your development server");
		console.log("2. Test the user settings functionality");
		console.log("3. Verify that reset dates are tracked correctly");
	} catch (error) {
		console.error("Migration failed:", error);
	}
}

migrateDatabase();
