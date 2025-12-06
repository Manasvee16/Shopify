// This file initializes the scheduler when the app starts in production
import { startScheduler } from '@/lib/scheduler';

if (process.env.NODE_ENV === 'production') {
  // Start scheduler in production only
  try {
    startScheduler();
    console.log('Scheduler initialized in production');
  } catch (error) {
    console.error('Failed to initialize scheduler:', error);
  }
}

export {};