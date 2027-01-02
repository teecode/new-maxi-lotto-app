// Draw-time helpers. Kept apart from lib/utils.ts, which almost every module imports,
// so moment only loads with the screens that show game times.
import moment from 'moment'

export const timeOnlyFormat = (gameTime: string) => {
	return moment(gameTime, 'YYYY-MM-DD h:mm:ss A').format('hh:mm A');
};

export const isGameClosed = (endGameTime: string) => {
	return moment(endGameTime, 'YYYY-MM-DD h:mm:ss A').isBefore(
		moment(new Date()).subtract(1, 'seconds')
	);
};

export const fullDateFormat = (date: string) => {
	return moment(date, 'YYYY-MM-DD h:mm:ss A').format('YYYY-MM-DD');
};

export const fullDateTimeFormat = (date: string) => {
	return moment(date, 'YYYY-MM-DD h:mm:ss A').format('YYYY-MM-DD HH:mm:ss');
};

export const timeFormat = (gameTime: string) => {
	return moment(gameTime, 'YYYY-MM-DD h:mm:ss A').format('hh:mm:ss A');
};

/** A draw time from the API ("YYYY-MM-DD h:mm:ss A", Nigerian time on the user's clock) as epoch milliseconds. */
export const gameTimeMs = (gameTime: string) => moment(gameTime, 'YYYY-MM-DD h:mm:ss A').valueOf();

/** "Today", "Tomorrow" or a short weekday for the day a draw closes. */
export const drawDayLabel = (gameTime: string, nowMs = Date.now()) => {
	const end = moment(gameTime, 'YYYY-MM-DD h:mm:ss A');
	const days = end.clone().startOf('day').diff(moment(nowMs).startOf('day'), 'days');
	if (days === 0) return 'Today';
	if (days === 1) return 'Tomorrow';
	return end.format('ddd D MMM');
};

/** The closing time of a draw as "4:27 PM". */
export const drawClockLabel = (gameTime: string) => moment(gameTime, 'YYYY-MM-DD h:mm:ss A').format('h:mm A');

/** How long until a draw closes: "2d 4h", "1h 35m", "8m", "45s"; null once closed. */
export const closesInLabel = (gameTime: string, nowMs = Date.now()) => {
	const left = gameTimeMs(gameTime) - nowMs;
	if (!(left > 0)) return null;
	const minutes = Math.floor(left / 60_000);
	if (minutes < 1) return `${Math.max(1, Math.floor(left / 1000))}s`;
	if (minutes < 60) return `${minutes}m`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ${minutes % 60}m`;
	return `${Math.floor(hours / 24)}d ${hours % 24}h`;
};
