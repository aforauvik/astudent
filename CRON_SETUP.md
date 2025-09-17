# Daily Task Reset Cron Job Setup

This document explains how to set up and use the automated daily task reset functionality.

## Overview

The system automatically resets "Daily" tasks to unchecked status at midnight in each user's timezone. This is implemented using a hybrid approach:

1. **Client-side**: Checks and resets when users open the app
2. **Server-side**: Cron job runs every hour as a backup

## Files Created

- `src/app/api/cron/reset-daily-tasks/route.js` - Main cron job endpoint
- `src/app/api/test-reset/route.js` - Test endpoint for manual testing
- `vercel.json` - Vercel cron job configuration
- `database-migration-user-settings.mjs` - Database migration for user settings

## Setup Instructions

### 1. Environment Variables

Add the following environment variable to your Vercel project:

```
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

**Important**: Use the service role key, not the anon key, as it needs admin privileges.

### 2. Run Database Migration

Execute the migration script to create the user_settings table:

```bash
node database-migration-user-settings.mjs
```

### 3. Deploy to Vercel

The cron job will automatically be set up when you deploy to Vercel with the `vercel.json` configuration.

## How It Works

### Cron Schedule

- **Schedule**: `0 0 * * *` (runs daily at midnight UTC)
- **Endpoint**: `/api/cron/reset-daily-tasks`
- **Method**: GET or POST
- **Note**: Hobby plan limitation - runs once per day instead of hourly

### Process

1. Fetches all users from the `user_settings` table
2. For each user, calculates the current date in their timezone
3. Compares with their last reset date
4. If it's a new day, resets all "Daily" tasks to unchecked
5. Updates the last reset date in both `user_settings` table and user metadata

### Timezone Handling

- Uses each user's stored timezone from their settings
- Falls back to 'UTC' if no timezone is stored
- Calculates midnight in the user's local timezone

## Testing

### Manual Test

Visit `/api/test-reset` to manually test the reset functionality:

```
https://your-app.vercel.app/api/test-reset
```

This will show you:

- Which users need resets
- What timezone each user is in
- Whether resets were successful
- Any errors that occurred

### Production Test

The cron job runs automatically every hour. You can check the Vercel function logs to see the execution results.

## Monitoring

### Vercel Dashboard

1. Go to your Vercel project dashboard
2. Navigate to the "Functions" tab
3. Look for the cron job executions
4. Check logs for any errors

### Response Format

The cron job returns JSON with:

```json
{
	"message": "Daily task reset completed",
	"resetCount": 5,
	"processedUsers": 10,
	"timestamp": "2024-01-15T12:00:00.000Z"
}
```

## Troubleshooting

### Common Issues

1. **No resets happening**: Check if users have timezone set in their settings
2. **Permission errors**: Ensure SUPABASE_SERVICE_ROLE_KEY is set correctly
3. **Database errors**: Verify the user_settings table exists and has proper RLS policies

### Debug Steps

1. Test with `/api/test-reset` endpoint
2. Check Vercel function logs
3. Verify environment variables are set
4. Ensure database migration was run successfully

## Security

- Uses Row Level Security (RLS) policies
- Service role key has admin privileges (keep secure)
- Users can only access their own settings
- Cron job runs server-side, not client-side

## Fallback

If the cron job fails, the client-side reset will still work when users open the app. This provides redundancy and ensures tasks are eventually reset.
