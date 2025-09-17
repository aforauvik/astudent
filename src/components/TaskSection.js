"use client";
import {useState, useEffect, useRef} from "react";
import {useRouter} from "next/navigation";
import {supabase} from "../lib/supabaseClient";
import {
	DndContext,
	closestCenter,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {useSortable} from "@dnd-kit/sortable";
import {CSS} from "@dnd-kit/utilities";

import {
	inputStyle,
	smallButton,
	secondaryButton,
	destructiveButton,
	addButton,
	listStyle,
} from "../app/AllStyles";

import {LuAlarmClock} from "react-icons/lu";
import {PiTimerFill} from "react-icons/pi";
import {LuClipboardCheck} from "react-icons/lu";

import {TiMediaPause} from "react-icons/ti";
import {TiMediaPlay} from "react-icons/ti";
import {TiMediaStop} from "react-icons/ti";
import {IoIosCloseCircle} from "react-icons/io";
import {IoPlayCircle} from "react-icons/io5";
import {LuGripVertical} from "react-icons/lu";
import LoadingState from "./Loading";
import EmptyState from "./EmptyState";
import DurationModal from "./DurationModal";
import ActiveRecallModal from "./ActiveRecallModal";
import {LuTimer, LuCalendarClock} from "react-icons/lu";

// Sortable Task Item Component
const SortableTaskItem = ({
	task,
	editingTask,
	editText,
	setEditText,
	updateTask,
	setEditingTask,
	setOpenDropdown,
	toggleTask,
	toggleDropdown,
	openDropdown,
	dropdownRef,
	inputStyle,
	secondaryButton,
	destructiveButton,
	listStyle,
	startEditing,
	deleteTask,
	formatDuration,
	formatStartTime,
	editingDuration,
	setEditingDuration,
	updateTaskDuration,
	editingStartTime,
	setEditingStartTime,
	updateTaskStartTime,
	handleStartTimeChange,
	handleStartTimeSave,
}) => {
	const {attributes, listeners, setNodeRef, transform, transition, isDragging} =
		useSortable({id: task.id});

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1,
	};

	return (
		<li
			ref={setNodeRef}
			style={style}
			className="flex items-center mt-2 space-x-2"
		>
			{editingTask === task.id ? (
				<>
					<input
						type="text"
						value={editText}
						onChange={(e) => setEditText(e.target.value)}
						className={inputStyle}
					/>
					<button className={secondaryButton} onClick={updateTask}>
						Save
					</button>
					<button
						className={destructiveButton}
						onClick={() => {
							setEditingTask(null);
							setOpenDropdown(null);
						}}
					>
						Cancel
					</button>
				</>
			) : (
				<>
					<button
						{...attributes}
						{...listeners}
						className="p-1 text-gray-400 hover:text-gray-600 dark:text-neutral-500 dark:hover:text-neutral-300 cursor-grab active:cursor-grabbing"
						title="Drag to reorder"
					>
						<LuGripVertical size={16} />
					</button>
					<label className={listStyle}>
						<div className="flex flex-col flex-1">
							<span
								className={`text-sm text-gray-950 dark:text-white ${
									task.done ? "line-through" : ""
								}`}
							>
								{task.text}
							</span>
							{task.duration && (
								<div className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-2">
									{task.start_time && formatStartTime(task.start_time) && (
										<div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
											<LuCalendarClock className="text-xs" />
											{editingStartTime === task.id ? (
												<input
													type="time"
													value={task.start_time}
													onChange={(e) =>
														handleStartTimeChange(task.id, e.target.value)
													}
													onBlur={() => {
														handleStartTimeSave(task.id);
														setEditingStartTime(null);
													}}
													onKeyDown={(e) => {
														if (e.key === "Enter") {
															handleStartTimeSave(task.id);
															setEditingStartTime(null);
														}
														if (e.key === "Escape") {
															setEditingStartTime(null);
														}
													}}
													className="text-xs bg-transparent border-none focus:ring-0 p-0 text-emerald-600 dark:text-emerald-400 [&::-webkit-calendar-picker-indicator]:filter [&::-webkit-calendar-picker-indicator]:dark:invert"
													autoFocus
												/>
											) : (
												<span
													className="cursor-pointer hover:underline"
													onClick={() => setEditingStartTime(task.id)}
												>
													{formatStartTime(task.start_time)}
												</span>
											)}
										</div>
									)}
									<div className="flex items-center gap-1">
										<LuTimer className="text-xs" />
										{editingDuration === task.id ? (
											<select
												value={task.duration}
												onChange={(e) =>
													updateTaskDuration(task.id, parseInt(e.target.value))
												}
												className="text-xs bg-transparent border-none focus:ring-0 p-0 text-emerald-600 dark:text-emerald-400"
												onBlur={() => setEditingDuration(null)}
												autoFocus
											>
												<option value={5}>5 minutes</option>
												<option value={10}>10 minutes</option>
												<option value={15}>15 minutes</option>
												<option value={30}>30 minutes</option>
												<option value={60}>1 hour</option>
												<option value={120}>2 hours</option>
												<option value={180}>3 hours</option>
												<option value={240}>4 hours</option>
											</select>
										) : (
											<span
												className="cursor-pointer hover:underline"
												onClick={() => setEditingDuration(task.id)}
											>
												{formatDuration(task.duration)}
											</span>
										)}
									</div>
								</div>
							)}
						</div>
						<input
							type="checkbox"
							className="shrink-0 ms-auto mt-0.5 border-gray-200 rounded text-blue-600 focus:ring-blue-500 disabled:opacity-50 disabled:pointer-events-none dark:bg-neutral-800 dark:border-neutral-700 dark:checked:bg-blue-500 dark:checked:border-blue-500 dark:focus:ring-offset-gray-800"
							checked={task.done}
							onChange={() => toggleTask(task.id)}
						/>
					</label>
					<div
						className="relative inline-flex"
						ref={openDropdown === task.id ? dropdownRef : null}
					>
						<button
							onClick={() => toggleDropdown(task.id)}
							className="flex justify-center items-center size-9 text-sm font-semibold rounded-lg bg-white text-gray-800 hover:bg-gray-50 focus:outline-none focus:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none dark:bg-neutral-950 dark:border-neutral-950 dark:text-white dark:hover:bg-neutral-800 dark:focus:bg-neutral-800"
						>
							<svg
								className="flex-none size-4 text-gray-600 dark:text-neutral-500"
								xmlns="http://www.w3.org/2000/svg"
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<circle cx="12" cy="12" r="1" />
								<circle cx="12" cy="5" r="1" />
								<circle cx="12" cy="19" r="1" />
							</svg>
						</button>
						{openDropdown === task.id && (
							<div className="p-1 space-y-0.5 absolute z-50 right-10 mt-2 bg-white shadow-md rounded-lg dark:bg-neutral-800 dark:border dark:border-neutral-700">
								<button
									className="flex items-center gap-x-3.5 w-full py-2 px-3 rounded-lg text-sm text-blue-600 hover:bg-gray-100 focus:outline-none focus:bg-gray-100 dark:text-blue-600 dark:hover:bg-blue-800/30 dark:hover:text-blue-600 dark:focus:bg-blue-800/30"
									onClick={() => startEditing(task)}
								>
									Edit
								</button>
								<button
									className="flex items-center gap-x-3.5 w-full py-2 px-3 rounded-lg text-sm text-red-500 hover:bg-gray-100 focus:outline-none focus:bg-gray-100 dark:text-red-500 dark:hover:bg-red-800/30 dark:hover:text-red-500 dark:focus:bg-red-800/30"
									onClick={() => deleteTask(task.id)}
								>
									Delete
								</button>
							</div>
						)}
					</div>
				</>
			)}
		</li>
	);
};

const TaskSection = ({title, onTaskChange, onDurationChange}) => {
	const [tasks, setTasks] = useState([]);
	const [taskInput, setTaskInput] = useState("");
	const [editingTask, setEditingTask] = useState(null);
	const [editText, setEditText] = useState("");
	const [openDropdown, setOpenDropdown] = useState(null);
	const [editingDuration, setEditingDuration] = useState(null);
	const [editingStartTime, setEditingStartTime] = useState(null);
	const [activeDay, setActiveDay] = useState("Daily");
	const [isLoading, setIsLoading] = useState(true);

	// Duration modal state
	const [showDurationModal, setShowDurationModal] = useState(false);
	const [pendingTaskText, setPendingTaskText] = useState("");

	// Timer state
	const [timerDuration, setTimerDuration] = useState(null);
	const [timerStart, setTimerStart] = useState(null);
	const [timerInterval, setTimerInterval] = useState(null);
	const [timerNow, setTimerNow] = useState(Date.now());
	const [showTimerOptions, setShowTimerOptions] = useState(false);
	const [isPaused, setIsPaused] = useState(false);
	const [pausedTime, setPausedTime] = useState(0);
	const [pauseStartTime, setPauseStartTime] = useState(null);

	// Active Recall Modal state
	const [showActiveRecallModal, setShowActiveRecallModal] = useState(false);

	const dropdownRef = useRef(null);
	const audioRef = useRef(null);
	const router = useRouter();

	// DnD sensors
	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		})
	);

	const days = [
		{value: "Daily", label: "Daily", mobileLabel: "D"},
		{value: "Mon", label: "Monday", mobileLabel: "M"},
		{value: "Tue", label: "Tuesday", mobileLabel: "T"},
		{value: "Wed", label: "Wednesday", mobileLabel: "W"},
		{value: "Thu", label: "Thursday", mobileLabel: "T"},
		{value: "Fri", label: "Friday", mobileLabel: "F"},
		{value: "Sat", label: "Saturday", mobileLabel: "S"},
		{value: "Sun", label: "Sunday", mobileLabel: "S"},
	];

	// Timer options
	const timerOptions = [
		{label: "5m", value: 5 * 60},
		{label: "10m", value: 10 * 60},
		{label: "15m", value: 15 * 60},
		{label: "25m ⭐️", value: 25 * 60},
		// {label: "30m", value: 30 * 60},
		{label: "1h", value: 60 * 60},
		// {label: "1.5h", value: 90 * 60},
		// {label: "2h", value: 120 * 60},
	];

	// Timer effect
	useEffect(() => {
		if (timerStart && timerDuration && !isPaused) {
			const interval = setInterval(() => {
				setTimerNow(Date.now());
			}, 1000);
			setTimerInterval(interval);
			return () => clearInterval(interval);
		} else if (timerInterval) {
			clearInterval(timerInterval);
			setTimerInterval(null);
		}
	}, [timerStart, timerDuration, isPaused]);

	// Calculate time passed and left
	let timePassed = 0;
	let timeLeft = 0;
	if (timerStart && timerDuration) {
		const currentPausedTime =
			isPaused && pauseStartTime
				? pausedTime + Math.floor((Date.now() - pauseStartTime) / 1000)
				: pausedTime;
		timePassed = Math.floor((timerNow - timerStart) / 1000) - currentPausedTime;
		timeLeft = Math.max(timerDuration - timePassed, 0);
	}

	// Play sound when timer is up, update productivity, and show active recall modal
	useEffect(() => {
		if (timeLeft === 0 && timerStart && audioRef.current) {
			audioRef.current.play();
			// Update productivity tracking when timer completes
			updateProductivityTracking();
			// Show active recall modal after timer completes
			setShowActiveRecallModal(true);
		}
	}, [timeLeft, timerStart]);

	useEffect(() => {
		fetchTasks();
		checkAndResetDailyTasks();

		const handleClickOutside = (e) => {
			if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
				setOpenDropdown(null);
			}
		};

		document.addEventListener("mousedown", handleClickOutside);

		return () => {
			document.removeEventListener("mousedown", handleClickOutside);
		};
	}, []);

	const fetchTasks = async () => {
		setIsLoading(true);
		const {data: sessionData, error: sessionError} =
			await supabase.auth.getSession();

		if (sessionError || !sessionData?.session) {
			await supabase.auth.signOut();
			router.push("/");
			return;
		}

		const userId = sessionData.session.user.id;

		const {data, error} = await supabase
			.from("tasks")
			.select("*")
			.eq("user_id", userId)
			.order("sort_order", {ascending: true})
			.order("created_at", {ascending: true});

		if (!error) {
			setTasks(data || []);
		}
		setIsLoading(false);
	};

	const checkAndResetDailyTasks = async () => {
		try {
			const {data: sessionData, error: sessionError} =
				await supabase.auth.getSession();

			if (sessionError || !sessionData?.session) {
				return;
			}

			const userId = sessionData.session.user.id;
			const userTimezone =
				sessionData.session.user.user_metadata?.timezone ||
				Intl.DateTimeFormat().resolvedOptions().timeZone;

			// Get current date in user's timezone
			const now = new Date();
			const userDate = new Date(
				now.toLocaleString("en-US", {timeZone: userTimezone})
			);
			const todayString = userDate.toISOString().split("T")[0]; // YYYY-MM-DD format

			// Get or create user settings
			let {data: userSettings, error: settingsError} = await supabase
				.from("user_settings")
				.select("last_reset_date, timezone")
				.eq("user_id", userId)
				.single();

			// If no settings exist, create them
			if (settingsError && settingsError.code === "PGRST116") {
				const {data: newSettings, error: createError} = await supabase
					.from("user_settings")
					.insert([
						{
							user_id: userId,
							timezone: userTimezone,
							last_reset_date: null,
						},
					])
					.select()
					.single();

				if (createError) {
					console.error("Error creating user settings:", createError);
					return;
				}
				userSettings = newSettings;
			} else if (settingsError) {
				console.error("Error fetching user settings:", settingsError);
				return;
			}

			// Check if we need to reset (new day in user's timezone)
			if (
				!userSettings.last_reset_date ||
				userSettings.last_reset_date !== todayString
			) {
				// Reset all Daily tasks to unchecked
				const {error: resetError} = await supabase
					.from("tasks")
					.update({done: false})
					.eq("user_id", userId)
					.eq("day_of_week", "Daily");

				if (!resetError) {
					// Update last reset date in user_settings table
					await supabase
						.from("user_settings")
						.update({
							last_reset_date: todayString,
							timezone: userTimezone,
							updated_at: new Date().toISOString(),
						})
						.eq("user_id", userId);

					// Also update user metadata as backup
					await supabase.auth.updateUser({
						data: {
							last_reset_date: todayString,
							timezone: userTimezone,
						},
					});

					// Refresh tasks to reflect the reset
					fetchTasks();
				}
			}
		} catch (error) {
			console.error("Error checking/resetting daily tasks:", error);
		}
	};

	// New: syncTasks (no spinner)
	const syncTasks = async () => {
		const {data: sessionData, error: sessionError} =
			await supabase.auth.getSession();
		if (sessionError || !sessionData?.session) return;
		const userId = sessionData.session.user.id;
		const {data, error} = await supabase
			.from("tasks")
			.select("*")
			.eq("user_id", userId)
			.order("sort_order", {ascending: true})
			.order("created_at", {ascending: true});
		if (!error) setTasks(data || []);
	};

	const addTask = async () => {
		if (taskInput.trim()) {
			setPendingTaskText(taskInput);
			setShowDurationModal(true);
		}
	};

	const handleDurationSave = async (duration, startTime) => {
		const {data: userData, error: userError} = await supabase.auth.getUser();

		if (userError || !userData?.user) {
			console.error("User not authenticated", userError);
			return;
		}

		const userId = userData.user.id;

		const maxSortOrder =
			tasks.length > 0 ? Math.max(...tasks.map((t) => t.sort_order || 0)) : 0;
		const newSortOrder = maxSortOrder + 1;

		// Create the task data object
		const taskData = {
			text: pendingTaskText,
			done: false,
			user_id: userId,
			day_of_week: activeDay,
			sort_order: newSortOrder,
			duration: duration,
		};

		// Only add start_time if it's provided and the column exists
		if (startTime) {
			taskData.start_time = startTime;
		}

		const {data, error} = await supabase
			.from("tasks")
			.insert([taskData])
			.select();

		if (!error && data && data.length > 0) {
			// Optimistically update local state
			setTasks([...tasks, data[0]]);
			setTaskInput("");
			// Optionally sync in background
			syncTasks();
			// Only update planned minutes if new task affects today's productivity
			if (duration) {
				const today = new Date();
				const jsDayToString = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
				const todayDayString = jsDayToString[today.getDay()];

				// Only update if this task affects today's productivity (Daily or today's specific day)
				if (activeDay === "Daily" || activeDay === todayDayString) {
					if (onDurationChange) {
						onDurationChange(duration);
					}
				}
			}
		} else {
			console.error("Error adding task:", error);
			console.error("Error details:", JSON.stringify(error, null, 2));
		}
	};

	const toggleTask = async (taskId) => {
		const task = tasks.find((t) => t.id === taskId);
		if (!task) return;

		const {error} = await supabase
			.from("tasks")
			.update({done: !task.done})
			.eq("id", taskId);

		if (!error) {
			// Optimistically update local state
			setTasks(tasks.map((t) => (t.id === taskId ? {...t, done: !t.done} : t)));
			// Optionally sync in background
			syncTasks();
			// Task check/uncheck does NOT affect productivity - only Pomodoro timer does
		}
	};

	const deleteTask = async (id) => {
		const {data: userData} = await supabase.auth.getUser();
		const task = tasks.find((t) => t.id === id);

		const {error} = await supabase
			.from("tasks")
			.delete()
			.eq("id", id)
			.eq("user_id", userData.user.id);

		if (!error) {
			// Optimistically update local state
			setTasks(tasks.filter((task) => task.id !== id));
			// Optionally sync in background
			syncTasks();
			// Task deletion does NOT affect productivity - only Pomodoro timer does
		}
	};

	const startEditing = (task) => {
		setEditingTask(task.id);
		setEditText(task.text);
	};

	const updateTask = async () => {
		if (editText.trim()) {
			const task = tasks.find((t) => t.id === editingTask);
			const {error} = await supabase
				.from("tasks")
				.update({text: editText})
				.eq("id", editingTask);
			setOpenDropdown(null);

			if (!error) {
				// Optimistically update local state
				setTasks(
					tasks.map((t) => (t.id === editingTask ? {...t, text: editText} : t))
				);
				setEditingTask(null);
				setEditText("");
				// Optionally sync in background
				syncTasks();
				// Task text editing does NOT affect productivity - only Pomodoro timer does
			}
		}
	};

	const updateTaskDuration = async (taskId, duration) => {
		const oldTask = tasks.find((t) => t.id === taskId);
		const oldDuration = oldTask?.duration || 0;

		const {error} = await supabase
			.from("tasks")
			.update({duration: duration})
			.eq("id", taskId);

		if (!error) {
			// Optimistically update local state
			setTasks(
				tasks.map((t) => (t.id === taskId ? {...t, duration: duration} : t))
			);
			setEditingDuration(null);
			// Optionally sync in background
			syncTasks();

			// Update planned minutes directly if duration changed and task affects today's productivity
			if (oldDuration !== duration) {
				const task = tasks.find((t) => t.id === taskId);
				const today = new Date();
				const jsDayToString = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
				const todayDayString = jsDayToString[today.getDay()];

				// Only update if this task affects today's productivity (Daily or today's specific day)
				if (
					task &&
					(task.day_of_week === "Daily" || task.day_of_week === todayDayString)
				) {
					const durationChange = duration - oldDuration;
					if (onDurationChange) {
						onDurationChange(durationChange);
					}
				}
			}
		}
	};

	const updateTaskStartTime = async (taskId, startTime) => {
		const {error} = await supabase
			.from("tasks")
			.update({start_time: startTime || null})
			.eq("id", taskId);

		if (!error) {
			// Optimistically update local state
			setTasks(
				tasks.map((t) =>
					t.id === taskId ? {...t, start_time: startTime || null} : t
				)
			);
			setEditingStartTime(null);
			// Optionally sync in background
			syncTasks();
		}
	};

	const handleStartTimeChange = (taskId, newTime) => {
		// Update local state immediately for better UX
		setTasks(
			tasks.map((t) => (t.id === taskId ? {...t, start_time: newTime} : t))
		);
	};

	const handleStartTimeSave = async (taskId) => {
		const task = tasks.find((t) => t.id === taskId);
		if (task) {
			await updateTaskStartTime(taskId, task.start_time);
		}
	};

	const updateProductivityTracking = async () => {
		if (timerDuration) {
			const completedMinutes = Math.floor(timerDuration / 60);

			// Get the current user
			const {data: userData, error: userError} = await supabase.auth.getUser();

			if (!userError && userData?.user) {
				const userId = userData.user.id;

				// Update the user's total productivity for today
				const today = new Date();
				const localToday = new Date(
					today.getFullYear(),
					today.getMonth(),
					today.getDate()
				);
				const todayDate = localToday.toISOString().split("T")[0]; // Local YYYY-MM-DD format

				// First, try to get existing productivity record for today
				const {data: existingData, error: fetchError} = await supabase
					.from("productivity")
					.select("*")
					.eq("user_id", userId)
					.eq("date", todayDate)
					.single();

				if (fetchError && fetchError.code !== "PGRST116") {
					// PGRST116 is "not found"
					console.error("Error fetching productivity data:", fetchError);
					return;
				}

				if (existingData) {
					// Update existing record
					const {error: updateError} = await supabase
						.from("productivity")
						.update({
							completed_minutes:
								existingData.completed_minutes + completedMinutes,
						})
						.eq("id", existingData.id);

					if (updateError) {
						console.error("Error updating productivity:", updateError);
					} else {
						// Notify parent component to refresh productivity
						if (onTaskChange) onTaskChange();
					}
				} else {
					// Create new record for today
					const {error: insertError} = await supabase
						.from("productivity")
						.insert([
							{
								user_id: userId,
								date: todayDate,
								completed_minutes: completedMinutes,
							},
						]);

					if (insertError) {
						console.error("Error inserting productivity:", insertError);
					} else {
						// Notify parent component to refresh productivity
						if (onTaskChange) onTaskChange();
					}
				}
			}
		}
	};

	const toggleDropdown = (taskId) => {
		setOpenDropdown(openDropdown === taskId ? null : taskId);
	};

	// Handle drag end
	const handleDragEnd = async (event) => {
		const {active, over} = event;

		if (active.id !== over.id) {
			const oldIndex = tasks.findIndex((item) => item.id === active.id);
			const newIndex = tasks.findIndex((item) => item.id === over.id);

			// Optimistically update local state
			const reorderedTasks = arrayMove(tasks, oldIndex, newIndex);
			setTasks(reorderedTasks);

			// Update sort_order for all affected items
			const updates = reorderedTasks.map((task, index) => ({
				id: task.id,
				sort_order: index + 1,
			}));

			// Batch update all items with new sort_order values
			for (const update of updates) {
				await supabase
					.from("tasks")
					.update({sort_order: update.sort_order})
					.eq("id", update.id);
			}
			// Optionally sync in background
			syncTasks();
			// Task reordering does NOT affect productivity - only Pomodoro timer does
		}
	};

	// Filter tasks for the active day
	const filteredTasks = tasks.filter((task) => task.day_of_week === activeDay);

	// Get today's day string (e.g., 'Tue')
	const jsDayToString = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
	const fullDayNames = [
		"Sunday",
		"Monday",
		"Tuesday",
		"Wednesday",
		"Thursday",
		"Friday",
		"Saturday",
	];
	const today = new Date();
	const todayDayString = jsDayToString[today.getDay()];
	const todayFullDayName = fullDayNames[today.getDay()];

	// Filter tasks for today (e.g., 'Tue'), but not 'Daily'
	const todayTasks = tasks.filter(
		(task) => task.day_of_week === todayDayString && activeDay === "Daily"
	);

	const startTimer = (duration) => {
		setTimerDuration(duration);
		setTimerStart(Date.now());
		setTimerNow(Date.now());
		setShowTimerOptions(false);
		setIsPaused(false);
		setPausedTime(0);
		setPauseStartTime(null);
	};

	const resetTimer = () => {
		setTimerDuration(null);
		setTimerStart(null);
		setTimerNow(Date.now());
		setShowTimerOptions(false);
		setIsPaused(false);
		setPausedTime(0);
		setPauseStartTime(null);
	};

	const pauseTimer = () => {
		if (timerStart && timerDuration && !isPaused) {
			setIsPaused(true);
			setPauseStartTime(Date.now());
		}
	};

	const resumeTimer = () => {
		if (timerStart && timerDuration && isPaused) {
			setIsPaused(false);
			// Add the time that was paused to the total paused time
			const pauseDuration = Math.floor((Date.now() - pauseStartTime) / 1000);
			setPausedTime(pausedTime + pauseDuration);
			setPauseStartTime(null);
			setTimerNow(Date.now()); // Update timer now to current time
		}
	};

	const formatTime = (seconds) => {
		const m = Math.floor(seconds / 60)
			.toString()
			.padStart(2, "0");
		const s = (seconds % 60).toString().padStart(2, "0");
		return `${m}:${s}`;
	};

	const formatDuration = (minutes) => {
		if (minutes < 60) {
			return `${minutes} minute${minutes !== 1 ? "s" : ""}`;
		} else {
			const hours = Math.floor(minutes / 60);
			const remainingMinutes = minutes % 60;
			if (remainingMinutes === 0) {
				return `${hours} hour${hours !== 1 ? "s" : ""}`;
			} else {
				return `${hours} hour${
					hours !== 1 ? "s" : ""
				} ${remainingMinutes} minute${remainingMinutes !== 1 ? "s" : ""}`;
			}
		}
	};

	const formatStartTime = (timeString) => {
		if (!timeString) return null;

		try {
			const [hours, minutes] = timeString.split(":");
			const hour = parseInt(hours);
			const minute = parseInt(minutes);

			// Convert to 12-hour format
			const period = hour >= 12 ? "PM" : "AM";
			const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
			const displayMinute = minute.toString().padStart(2, "0");

			return `${displayHour}:${displayMinute} ${period}`;
		} catch (error) {
			return timeString; // Return original if parsing fails
		}
	};

	return (
		<div className="p-4 mt-2 bg-white border border-gray-200 rounded-xl shadow-sm dark:bg-neutral-950 dark:border-neutral-900 md:w-full sm:w-1/2 w-full">
			<div className="flex flex-row justify-between items-start">
				<h2 className="text-lg text-neutral-800 dark:text-white font-semibold mb-4">
					🔥 Do
				</h2>

				<div className="flex items-center gap-2">
					{/* Timer display */}
					{timerStart && timerDuration && (
						<div className="flex items-center gap-2 px-2 py-1 rounded-md bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800">
							{/* <button
								onClick={isPaused ? resumeTimer : pauseTimer}
								className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200"
								title={isPaused ? "Resume" : "Pause"}
							>
								{isPaused ? <TiMediaPlay /> : <TiMediaPause />}
							</button> */}
							<span className="text-xs font-mono text-emerald-700 dark:text-emerald-300">
								{formatTime(timeLeft)}
							</span>

							<button
								onClick={resetTimer}
								className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-200"
								title="Stop"
							>
								<IoIosCloseCircle />
							</button>
						</div>
					)}

					{/* Timer button */}
					<div className="relative flex justify-center items-center gap-1">
						<button
							onClick={() => setShowTimerOptions(!showTimerOptions)}
							className="px-2 py-1 w-full justify-center items-center flex gap-1 rounded-md border border-emerald-500/25 bg-emerald-400/30 dark:bg-emerald-900/30 text-emerald-500  font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900 transition"
						>
							<span className="text-xs  text-emerald-500">Pomodoro Timer</span>{" "}
							<LuAlarmClock className="text-lg" />
						</button>

						{/* Timer options dropdown */}
						{showTimerOptions && (
							<div className="absolute right-0 top-full mt-1 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg shadow-lg z-10 min-w-[120px]">
								{timerOptions.map((opt) => (
									<button
										key={opt.value}
										onClick={() => startTimer(opt.value)}
										className="w-full px-3 py-2 text-left text-sm text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-neutral-700 first:rounded-t-lg last:rounded-b-lg"
									>
										{opt.label}
									</button>
								))}
							</div>
						)}
					</div>
				</div>
			</div>

			<div className="flex flex-col">
				<div className="flex rounded-lg shadow-sm mb-4">
					<input
						type="text"
						value={taskInput}
						onChange={(e) => setTaskInput(e.target.value)}
						className={inputStyle}
						placeholder={`e.g. 12 PM - 1 PM - Practice Math (${activeDay})`}
					/>
					<button type="button" onClick={addTask} className={addButton}>
						Add
					</button>
				</div>
				<div className="flex bg-gray-100 dark:bg-neutral-900 p-1 rounded-lg">
					{days.map((day) => (
						<button
							key={day.value}
							onClick={() => setActiveDay(day.value)}
							className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors ${
								activeDay === day.value
									? "bg-white dark:bg-neutral-800 text-gray-900 dark:text-white shadow-sm"
									: "text-gray-600 dark:text-neutral-400 hover:text-gray-900 dark:hover:text-white"
							}`}
						>
							<span className="sm:hidden">{day.mobileLabel}</span>
							<span className="hidden sm:inline">{day.value}</span>
						</button>
					))}
				</div>
			</div>

			<div className="mt-4">
				<h2 className="text-sm font-semibold my-4 text-gray-500 dark:text-neutral-400">
					{activeDay === "Daily"
						? "Daily"
						: days.find((day) => day.value === activeDay)?.label}
				</h2>
				{isLoading ? (
					<LoadingState />
				) : filteredTasks.length === 0 ? (
					<EmptyState
						imageState="taskEmptyImage"
						description="emptyTaskMessage"
					/>
				) : (
					<DndContext
						sensors={sensors}
						collisionDetection={closestCenter}
						onDragEnd={handleDragEnd}
					>
						<SortableContext
							items={filteredTasks.map((task) => task.id)}
							strategy={verticalListSortingStrategy}
						>
							<ul>
								{filteredTasks.map((task) => (
									<SortableTaskItem
										key={task.id}
										task={task}
										editingTask={editingTask}
										editText={editText}
										setEditText={setEditText}
										updateTask={updateTask}
										setEditingTask={setEditingTask}
										setOpenDropdown={setOpenDropdown}
										toggleTask={toggleTask}
										toggleDropdown={toggleDropdown}
										openDropdown={openDropdown}
										dropdownRef={dropdownRef}
										inputStyle={inputStyle}
										secondaryButton={secondaryButton}
										destructiveButton={destructiveButton}
										listStyle={listStyle}
										startEditing={startEditing}
										deleteTask={deleteTask}
										formatDuration={formatDuration}
										formatStartTime={formatStartTime}
										editingDuration={editingDuration}
										setEditingDuration={setEditingDuration}
										updateTaskDuration={updateTaskDuration}
										editingStartTime={editingStartTime}
										setEditingStartTime={setEditingStartTime}
										updateTaskStartTime={updateTaskStartTime}
										handleStartTimeChange={handleStartTimeChange}
										handleStartTimeSave={handleStartTimeSave}
									/>
								))}
							</ul>
						</SortableContext>
					</DndContext>
				)}

				{/* Show today's tasks under Daily, if any and if activeDay is Daily */}
				{activeDay === "Daily" && todayTasks.length > 0 && !isLoading && (
					<>
						<h3 className="text-sm font-semibold mt-6 mb-4 text-gray-400 dark:text-neutral-400">
							{todayFullDayName} Only
						</h3>
						<DndContext
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={handleDragEnd}
						>
							<SortableContext
								items={todayTasks.map((task) => task.id)}
								strategy={verticalListSortingStrategy}
							>
								<ul>
									{todayTasks.map((task) => (
										<SortableTaskItem
											key={task.id}
											task={task}
											editingTask={editingTask}
											editText={editText}
											setEditText={setEditText}
											updateTask={updateTask}
											setEditingTask={setEditingTask}
											setOpenDropdown={setOpenDropdown}
											toggleTask={toggleTask}
											toggleDropdown={toggleDropdown}
											openDropdown={openDropdown}
											dropdownRef={dropdownRef}
											inputStyle={inputStyle}
											secondaryButton={secondaryButton}
											destructiveButton={destructiveButton}
											listStyle={listStyle}
											startEditing={startEditing}
											deleteTask={deleteTask}
											formatDuration={formatDuration}
											formatStartTime={formatStartTime}
											editingDuration={editingDuration}
											setEditingDuration={setEditingDuration}
											updateTaskDuration={updateTaskDuration}
											editingStartTime={editingStartTime}
											setEditingStartTime={setEditingStartTime}
											updateTaskStartTime={updateTaskStartTime}
											handleStartTimeChange={handleStartTimeChange}
											handleStartTimeSave={handleStartTimeSave}
										/>
									))}
								</ul>
							</SortableContext>
						</DndContext>
					</>
				)}
			</div>
			<audio ref={audioRef} src="/time-up.mp3" preload="auto" />

			{/* Duration Modal */}
			<DurationModal
				isOpen={showDurationModal}
				onClose={() => setShowDurationModal(false)}
				taskText={pendingTaskText}
				onSave={handleDurationSave}
			/>

			{/* Active Recall Modal */}
			<ActiveRecallModal
				isOpen={showActiveRecallModal}
				onClose={() => setShowActiveRecallModal(false)}
			/>
		</div>
	);
};

export default TaskSection;
