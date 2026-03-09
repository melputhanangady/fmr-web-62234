/** localStorage key: when set to 'true', the first-time app tour is not shown. */
export const APP_TOUR_STORAGE_KEY = 'app-tour-completed';

export function setAppTourCompleted(completed: boolean): void {
  if (completed) {
    localStorage.setItem(APP_TOUR_STORAGE_KEY, 'true');
  } else {
    localStorage.removeItem(APP_TOUR_STORAGE_KEY);
  }
}

export function hasCompletedAppTour(): boolean {
  return localStorage.getItem(APP_TOUR_STORAGE_KEY) === 'true';
}
