import { registerRootComponent } from 'expo';

import App from './src/App';
import './src/notifications/background-task';
import './src/notifications/setup';
import './src/features/workouts/location-task';

registerRootComponent(App);
